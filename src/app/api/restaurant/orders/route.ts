import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireRole, handleAuthError } from "@/lib/rbac";
import { OrderStatus } from "@prisma/client";
import { autoDispatchOrder } from "@/lib/dispatch";

export async function GET() {
  try {
    const user = await requireRole(["RESTAURANT", "ADMIN", "SUPER_ADMIN"]);
    const restaurant = await prisma.restaurant.findUnique({
      where: { userId: user.id },
    });

    if (!restaurant) {
      return NextResponse.json(
        { success: false, error: "Restaurant not found" },
        { status: 404 }
      );
    }

    const orders = await prisma.order.findMany({
      where: { restaurantId: restaurant.id },
      include: {
        customer: {
          include: {
            user: { select: { firstName: true, lastName: true, phone: true } },
          },
        },
        rider: {
          include: {
            user: { select: { firstName: true, lastName: true, phone: true } },
          },
        },
        items: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, data: orders });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireRole(["RESTAURANT", "ADMIN", "SUPER_ADMIN"]);
    const restaurant = await prisma.restaurant.findUnique({
      where: { userId: user.id },
    });

    if (!restaurant) {
      return NextResponse.json(
        { success: false, error: "Restaurant not found" },
        { status: 404 }
      );
    }

    const { orderId, status, cancelReason } = await req.json();

    const order = await prisma.order.findFirst({
      where: { id: orderId, restaurantId: restaurant.id },
      include: { customer: true },
    });

    if (!order) {
      return NextResponse.json(
        { success: false, error: "Order not found" },
        { status: 404 }
      );
    }

    const validTransitions: OrderStatus[] = [
      OrderStatus.CONFIRMED,
      OrderStatus.PREPARING,
      OrderStatus.READY_FOR_PICKUP,
      OrderStatus.CANCELLED,
    ];

    if (!validTransitions.includes(status)) {
      return NextResponse.json(
        { success: false, error: "Invalid status transition" },
        { status: 400 }
      );
    }

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: {
        status,
        ...(status === "CONFIRMED" ? { acceptedAt: new Date() } : {}),
        ...(status === "READY_FOR_PICKUP" ? { preparedAt: new Date() } : {}),
        ...(status === "CANCELLED"
          ? {
              cancelledAt: new Date(),
              cancelReason: cancelReason || "Rejected by restaurant",
            }
          : {}),
      },
    });

    await prisma.notification.create({
      data: {
        userId: order.customer.userId,
        type:
          status === "CONFIRMED"
            ? "ORDER_CONFIRMED"
            : status === "PREPARING"
            ? "ORDER_PREPARING"
            : status === "READY_FOR_PICKUP"
            ? "ORDER_READY"
            : "ORDER_CANCELLED",
        title: `Order ${order.orderNumber} ${status.replace(/_/g, " ")}`,
        message: `${restaurant.name} updated your order status to ${status
          .replace(/_/g, " ")
          .toLowerCase()}.`,
        data: { orderId: order.id },
      },
    });

    if (status === "CONFIRMED" && !order.riderId) {
      await autoDispatchOrder(order.id).catch((err) =>
        console.error("Auto-dispatch error:", err)
      );
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return handleAuthError(error);
  }
}
