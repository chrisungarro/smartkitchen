import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireRole, handleAuthError } from "@/lib/rbac";
import { autoDispatchOrder } from "@/lib/dispatch";

export async function GET() {
  try {
    await requireRole(["ADMIN", "SUPER_ADMIN"]);

    const [unassignedOrders, dispatchLogs, onlineRiders] = await Promise.all([
      prisma.order.findMany({
        where: {
          riderId: null,
          status: { in: ["CONFIRMED", "PREPARING", "READY_FOR_PICKUP"] },
        },
        include: {
          restaurant: { select: { name: true, city: true } },
        },
        orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
      }),
      prisma.dispatchLog.findMany({
        orderBy: { offeredAt: "desc" },
        take: 40,
        include: {
          order: { select: { orderNumber: true } },
          rider: {
            include: {
              user: { select: { firstName: true, lastName: true } },
            },
          },
        },
      }),
      prisma.rider.findMany({
        where: { isOnline: true, verificationStatus: "APPROVED" },
        include: {
          user: { select: { firstName: true, lastName: true, phone: true } },
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: { unassignedOrders, dispatchLogs, onlineRiders },
    });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireRole(["ADMIN", "SUPER_ADMIN", "RESTAURANT"]);
    const { orderId } = await req.json();

    if (!orderId) {
      return NextResponse.json(
        { success: false, error: "orderId is required" },
        { status: 400 }
      );
    }

    const result = await autoDispatchOrder(orderId);
    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    return handleAuthError(error);
  }
}
