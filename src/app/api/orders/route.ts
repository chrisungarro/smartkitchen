import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireAuth, handleAuthError } from "@/lib/rbac";
import { orderSchema } from "@/lib/validations";
import {
  calculateDistance,
  estimateDeliveryTime,
  generateOrderId,
} from "@/lib/utils";
import { OrderStatus, PaymentStatus } from "@prisma/client";

export async function GET() {
  try {
    const user = await requireAuth();

    const customer = await prisma.customer.findUnique({
      where: { userId: user.id },
    });

    if (!customer) {
      return NextResponse.json({ success: true, data: [] });
    }

    const orders = await prisma.order.findMany({
      where: { customerId: customer.id },
      include: {
        restaurant: {
          select: { id: true, name: true, slug: true, logo: true, phone: true },
        },
        rider: {
          include: {
            user: { select: { firstName: true, lastName: true, phone: true } },
          },
        },
        items: true,
        payment: true,
        refunds: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, data: orders });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const parsed = orderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid order data",
        },
        { status: 400 }
      );
    }

    const {
      restaurantId,
      items,
      deliveryAddressId,
      paymentMethod,
      specialInstructions,
      couponCode,
    } = parsed.data;

    let customer = await prisma.customer.findUnique({
      where: { userId: user.id },
    });

    if (!customer) {
      customer = await prisma.customer.create({
        data: { userId: user.id },
      });
    }

    const [restaurant, address] = await Promise.all([
      prisma.restaurant.findUnique({ where: { id: restaurantId } }),
      prisma.address.findFirst({
        where: { id: deliveryAddressId, userId: user.id },
      }),
    ]);

    if (!restaurant || !restaurant.isActive) {
      return NextResponse.json(
        { success: false, error: "Restaurant not found or inactive" },
        { status: 404 }
      );
    }

    if (!address) {
      return NextResponse.json(
        { success: false, error: "Delivery address not found" },
        { status: 404 }
      );
    }

    // Fetch menu items and compute subtotal
    const menuItemIds = items.map((i) => i.menuItemId);
    const dbMenuItems = await prisma.menuItem.findMany({
      where: { id: { in: menuItemIds }, restaurantId },
    });

    if (dbMenuItems.length !== menuItemIds.length) {
      return NextResponse.json(
        { success: false, error: "One or more menu items are unavailable" },
        { status: 400 }
      );
    }

    let subtotal = 0;
    const orderItemsData = items.map((item) => {
      const dbItem = dbMenuItems.find((m) => m.id === item.menuItemId)!;
      const basePrice = Number(dbItem.discountPrice ?? dbItem.price);
      subtotal += basePrice * item.quantity;
      return {
        menuItemId: dbItem.id,
        name: dbItem.name,
        price: basePrice,
        quantity: item.quantity,
        options: item.options || {},
        specialInstructions: item.specialInstructions,
      };
    });

    const distanceKm = calculateDistance(
      restaurant.latitude,
      restaurant.longitude,
      address.latitude,
      address.longitude
    );
    const deliveryFee = Math.max(800, Math.round(500 + distanceKm * 150));
    const serviceFee = Math.round(subtotal * 0.05);

    let discount = 0;
    if (couponCode) {
      const coupon = await prisma.coupon.findUnique({
        where: { code: couponCode.toUpperCase(), isActive: true },
      });
      if (
        coupon &&
        coupon.startsAt <= new Date() &&
        coupon.endsAt >= new Date() &&
        (!coupon.minOrder || subtotal >= Number(coupon.minOrder)) &&
        (!coupon.usageLimit || coupon.usedCount < coupon.usageLimit)
      ) {
        if (coupon.discountType === "PERCENTAGE") {
          discount = (subtotal * Number(coupon.discountValue)) / 100;
          if (coupon.maxDiscount) {
            discount = Math.min(discount, Number(coupon.maxDiscount));
          }
        } else {
          discount = Number(coupon.discountValue);
        }
        await prisma.coupon.update({
          where: { id: coupon.id },
          data: { usedCount: { increment: 1 } },
        });
      }
    }

    const total = Math.max(0, subtotal + deliveryFee + serviceFee - discount);
    const commissionAmount = (subtotal * restaurant.commissionRate) / 100;
    const estMinutes = estimateDeliveryTime(distanceKm);
    const orderNumber = generateOrderId();

    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          orderNumber,
          customerId: customer.id,
          restaurantId: restaurant.id,
          deliveryAddressId: address.id,
          deliveryAddressSnap: {
            label: address.label,
            address: address.address,
            city: address.city,
            state: address.state,
            latitude: address.latitude,
            longitude: address.longitude,
          },
          status: OrderStatus.PENDING,
          subtotal,
          deliveryFee,
          serviceFee,
          discount,
          total,
          commissionAmount,
          couponCode: couponCode?.toUpperCase(),
          paymentMethod,
          paymentStatus:
            paymentMethod === "CASH"
              ? PaymentStatus.PENDING
              : PaymentStatus.SUCCESS,
          specialInstructions,
          deliveryPin: Math.floor(1000 + Math.random() * 9000).toString(),
          estimatedPrepTime: restaurant.averageDeliveryTime,
          estimatedDeliveryTime: new Date(Date.now() + estMinutes * 60000),
          items: {
            create: orderItemsData,
          },
          payment: {
            create: {
              provider: paymentMethod,
              reference: `TX-${orderNumber}`,
              amount: total,
              status:
                paymentMethod === "CASH"
                  ? PaymentStatus.PENDING
                  : PaymentStatus.SUCCESS,
              paidAt: paymentMethod === "CASH" ? null : new Date(),
            },
          },
        },
        include: { items: true, restaurant: true },
      });

      // Notify customer & restaurant owner
      await tx.notification.createMany({
        data: [
          {
            userId: user.id,
            type: "ORDER_PLACED",
            title: "Order Placed!",
            message: `Order ${orderNumber} has been sent to ${restaurant.name}.`,
            data: { orderId: created.id },
          },
          {
            userId: restaurant.userId,
            type: "ORDER_PLACED",
            title: "New Incoming Order",
            message: `Order ${orderNumber} (${orderItemsData.length} items) awaiting confirmation.`,
            data: { orderId: created.id },
          },
        ],
      });

      return created;
    });

    return NextResponse.json({ success: true, data: order }, { status: 201 });
  } catch (error) {
    console.error("POST /api/orders error:", error);
    return handleAuthError(error);
  }
}
