import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireRole, handleAuthError } from "@/lib/rbac";
import { DispatchStatus, OrderStatus, RefundStatus, TicketStatus } from "@prisma/client";

export async function GET() {
  try {
    await requireRole(["ADMIN", "SUPER_ADMIN"]);

    const [orders, availableRiders, refunds, tickets] = await Promise.all([
      prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          restaurant: { select: { name: true } },
          customer: {
            include: { user: { select: { firstName: true, lastName: true } } },
          },
          rider: {
            include: { user: { select: { firstName: true, lastName: true } } },
          },
        },
      }),
      prisma.rider.findMany({
        where: { verificationStatus: "APPROVED" },
        include: {
          user: { select: { firstName: true, lastName: true } },
        },
      }),
      prisma.refund.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          order: { select: { orderNumber: true, total: true } },
        },
      }),
      prisma.supportTicket.findMany({
        orderBy: { updatedAt: "desc" },
        include: {
          user: { select: { firstName: true, lastName: true, email: true } },
          messages: { orderBy: { createdAt: "asc" } },
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: { orders, availableRiders, refunds, tickets },
    });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireRole(["ADMIN", "SUPER_ADMIN"]);
    const body = await req.json();
    const { action, orderId, riderId, refundId, status, ticketId, message } =
      body;

    if (action === "REASSIGN_RIDER") {
      await prisma.$transaction([
        prisma.order.update({
          where: { id: orderId },
          data: { riderId },
        }),
        prisma.dispatchLog.create({
          data: {
            orderId,
            riderId,
            status: DispatchStatus.ACCEPTED,
            isManualOverride: true,
            overriddenBy: admin.id,
            respondedAt: new Date(),
            reason: "Manual admin override",
          },
        }),
        prisma.auditLog.create({
          data: {
            userId: admin.id,
            action: "REASSIGN_RIDER",
            entity: "Order",
            entityId: orderId,
            details: { riderId },
          },
        }),
      ]);
      return NextResponse.json({ success: true });
    }

    if (action === "PROCESS_REFUND") {
      const refStatus = status as RefundStatus;
      const refund = await prisma.refund.update({
        where: { id: refundId },
        data: {
          status: refStatus,
          processedBy: admin.id,
          processedAt: new Date(),
        },
      });

      if (refStatus === RefundStatus.APPROVED || refStatus === RefundStatus.PROCESSED) {
        await prisma.order.update({
          where: { id: refund.orderId },
          data: { status: OrderStatus.REFUNDED },
        });
      }

      await prisma.auditLog.create({
        data: {
          userId: admin.id,
          action: "PROCESS_REFUND",
          entity: "Refund",
          entityId: refundId,
          details: { status: refStatus },
        },
      });
      return NextResponse.json({ success: true, data: refund });
    }

    if (action === "RESOLVE_TICKET") {
      if (message) {
        await prisma.ticketMessage.create({
          data: {
            ticketId,
            senderId: admin.id,
            message,
            isAdmin: true,
          },
        });
      }
      if (status) {
        await prisma.supportTicket.update({
          where: { id: ticketId },
          data: { status: status as TicketStatus },
        });
      }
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
