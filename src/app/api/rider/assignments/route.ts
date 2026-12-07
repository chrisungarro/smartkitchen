import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireRole, handleAuthError } from "@/lib/rbac";
import { DispatchStatus, OrderStatus } from "@prisma/client";

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole(["RIDER", "ADMIN", "SUPER_ADMIN"]);
    const rider = await prisma.rider.findUnique({
      where: { userId: user.id },
    });

    if (!rider) {
      return NextResponse.json(
        { success: false, error: "Rider not found" },
        { status: 404 }
      );
    }

    const { action, dispatchLogId, orderId, reason, deliveryProofImage, pin } =
      await req.json();

    if (action === "ACCEPT_OFFER") {
      const log = await prisma.dispatchLog.findFirst({
        where: { id: dispatchLogId, riderId: rider.id, status: "OFFERED" },
        include: { order: { include: { customer: true, restaurant: true } } },
      });

      if (!log) {
        return NextResponse.json(
          { success: false, error: "Dispatch offer no longer available" },
          { status: 404 }
        );
      }

      if (log.expiresAt && log.expiresAt < new Date()) {
        await prisma.dispatchLog.update({
          where: { id: log.id },
          data: { status: DispatchStatus.TIMED_OUT, respondedAt: new Date() },
        });
        return NextResponse.json(
          { success: false, error: "Offer expired" },
          { status: 400 }
        );
      }

      await prisma.$transaction([
        prisma.dispatchLog.update({
          where: { id: log.id },
          data: { status: DispatchStatus.ACCEPTED, respondedAt: new Date() },
        }),
        prisma.order.update({
          where: { id: log.orderId },
          data: { riderId: rider.id },
        }),
        prisma.rider.update({
          where: { id: rider.id },
          data: {
            currentWorkload: { increment: 1 },
            isAvailable: rider.currentWorkload + 1 < rider.maxWorkload,
          },
        }),
        prisma.notification.create({
          data: {
            userId: log.order.customer.userId,
            type: "RIDER_ASSIGNED",
            title: "Rider Assigned!",
            message: `${user.firstName} is on the way to pick up your order from ${log.order.restaurant.name}.`,
            data: { orderId: log.orderId },
          },
        }),
      ]);

      return NextResponse.json({
        success: true,
        message: "Delivery job accepted",
      });
    }

    if (action === "REJECT_OFFER") {
      await prisma.dispatchLog.updateMany({
        where: { id: dispatchLogId, riderId: rider.id, status: "OFFERED" },
        data: {
          status: DispatchStatus.REJECTED,
          respondedAt: new Date(),
          reason: reason || "Rider declined",
        },
      });

      return NextResponse.json({
        success: true,
        message: "Offer rejected",
      });
    }

    if (action === "UPDATE_DELIVERY") {
      const order = await prisma.order.findFirst({
        where: { id: orderId, riderId: rider.id },
        include: { customer: true },
      });

      if (!order) {
        return NextResponse.json(
          { success: false, error: "Assigned order not found" },
          { status: 404 }
        );
      }

      const nextStatus = bodyStatusMap(reason);
      if (!nextStatus) {
        return NextResponse.json(
          { success: false, error: "Invalid delivery status" },
          { status: 400 }
        );
      }

      if (nextStatus === "DELIVERED" && order.deliveryPin && pin && pin !== order.deliveryPin) {
        return NextResponse.json(
          { success: false, error: "Invalid delivery confirmation PIN" },
          { status: 400 }
        );
      }

      const riderFee = Math.round(Number(order.deliveryFee) * 0.8);

      await prisma.$transaction(async (tx) => {
        await tx.order.update({
          where: { id: order.id },
          data: {
            status: nextStatus,
            ...(nextStatus === "PICKED_UP" ? { pickedUpAt: new Date() } : {}),
            ...(nextStatus === "DELIVERED"
              ? {
                  actualDeliveryTime: new Date(),
                  deliveryProofImage: deliveryProofImage || null,
                }
              : {}),
          },
        });

        if (nextStatus === "DELIVERED") {
          await tx.dispatchLog.updateMany({
            where: { orderId: order.id, riderId: rider.id, status: "ACCEPTED" },
            data: { status: DispatchStatus.DELIVERED },
          });

          await tx.rider.update({
            where: { id: rider.id },
            data: {
              currentWorkload: Math.max(0, rider.currentWorkload - 1),
              isAvailable: true,
              totalDeliveries: { increment: 1 },
              walletBalance: { increment: riderFee },
            },
          });
        }

        await tx.notification.create({
          data: {
            userId: order.customer.userId,
            type:
              nextStatus === "DELIVERED"
                ? "ORDER_DELIVERED"
                : "RIDER_ARRIVING",
            title:
              nextStatus === "DELIVERED"
                ? "Order Delivered!"
                : `Order ${order.orderNumber} ${nextStatus.replace(/_/g, " ")}`,
            message:
              nextStatus === "DELIVERED"
                ? "Enjoy your meal! Please rate your restaurant and rider."
                : "Your rider is heading to your delivery address.",
            data: { orderId: order.id },
          },
        });
      });

      return NextResponse.json({ success: true });
    }

    return NextResponse.json(
      { success: false, error: "Unsupported action" },
      { status: 400 }
    );
  } catch (error) {
    return handleAuthError(error);
  }
}

function bodyStatusMap(val: string): OrderStatus | null {
  if (val === "PICKED_UP") return OrderStatus.PICKED_UP;
  if (val === "IN_TRANSIT") return OrderStatus.IN_TRANSIT;
  if (val === "DELIVERED") return OrderStatus.DELIVERED;
  return null;
}
