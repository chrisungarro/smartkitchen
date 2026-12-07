import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireAuth, handleAuthError } from "@/lib/rbac";
import { OrderStatus } from "@prisma/client";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        restaurant: {
          select: {
            id: true,
            name: true,
            slug: true,
            logo: true,
            address: true,
            phone: true,
            latitude: true,
            longitude: true,
          },
        },
        rider: {
          include: {
            user: {
              select: { firstName: true, lastName: true, phone: true, avatar: true },
            },
          },
        },
        items: true,
        payment: true,
        refunds: true,
        reviews: true,
        dispatchLogs: {
          orderBy: { offeredAt: "desc" },
          take: 5,
        },
      },
    });

    if (!order) {
      return NextResponse.json(
        { success: false, error: "Order not found" },
        { status: 404 }
      );
    }

    // Verify ownership unless admin
    if (user.role === "CUSTOMER") {
      const customer = await prisma.customer.findUnique({
        where: { userId: user.id },
      });
      if (!customer || order.customerId !== customer.id) {
        return NextResponse.json(
          { success: false, error: "Forbidden" },
          { status: 403 }
        );
      }
    }

    return NextResponse.json({ success: true, data: order });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const body = await req.json();
    const { action, reason, targetType, rating, comment } = body;

    const customer = await prisma.customer.findUnique({
      where: { userId: user.id },
    });

    const order = await prisma.order.findUnique({
      where: { id },
      include: { restaurant: true, rider: true },
    });

    if (!order || !customer || order.customerId !== customer.id) {
      return NextResponse.json(
        { success: false, error: "Order not found" },
        { status: 404 }
      );
    }

    if (action === "CANCEL") {
      if (order.status !== "PENDING" && order.status !== "CONFIRMED") {
        return NextResponse.json(
          {
            success: false,
            error: "Order can no longer be cancelled as preparation has started",
          },
          { status: 400 }
        );
      }

      const updated = await prisma.order.update({
        where: { id },
        data: {
          status: OrderStatus.CANCELLED,
          cancelledAt: new Date(),
          cancelReason: reason || "Cancelled by customer",
        },
      });

      return NextResponse.json({ success: true, data: updated });
    }

    if (action === "REQUEST_REFUND") {
      const refund = await prisma.refund.create({
        data: {
          orderId: order.id,
          requestedBy: user.id,
          amount: order.total,
          reason: reason || "Customer requested refund",
        },
      });

      return NextResponse.json({ success: true, data: refund });
    }

    if (action === "REVIEW") {
      const review = await prisma.review.create({
        data: {
          userId: user.id,
          orderId: order.id,
          restaurantId:
            targetType === "RESTAURANT" ? order.restaurantId : undefined,
          riderId: targetType === "RIDER" ? order.riderId || undefined : undefined,
          targetType: targetType || "RESTAURANT",
          rating: Number(rating),
          comment,
        },
      });

      // Recalculate rating
      if (targetType === "RESTAURANT") {
        const agg = await prisma.review.aggregate({
          where: { restaurantId: order.restaurantId, targetType: "RESTAURANT" },
          _avg: { rating: true },
          _count: { rating: true },
        });
        await prisma.restaurant.update({
          where: { id: order.restaurantId },
          data: {
            rating: agg._avg.rating || 5,
            totalRatings: agg._count.rating,
          },
        });
      } else if (targetType === "RIDER" && order.riderId) {
        const agg = await prisma.review.aggregate({
          where: { riderId: order.riderId, targetType: "RIDER" },
          _avg: { rating: true },
          _count: { rating: true },
        });
        await prisma.rider.update({
          where: { id: order.riderId },
          data: {
            rating: agg._avg.rating || 5,
            totalRatings: agg._count.rating,
          },
        });
      }

      return NextResponse.json({ success: true, data: review });
    }

    return NextResponse.json(
      { success: false, error: "Unsupported action" },
      { status: 400 }
    );
  } catch (error) {
    return handleAuthError(error);
  }
}
