import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireRole, handleAuthError } from "@/lib/rbac";
import { SettlementStatus } from "@prisma/client";

export async function GET() {
  try {
    await requireRole(["ADMIN", "SUPER_ADMIN"]);

    const [settlements, payments, settings] = await Promise.all([
      prisma.settlement.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          restaurant: { select: { name: true } },
          rider: {
            include: { user: { select: { firstName: true, lastName: true } } },
          },
        },
      }),
      prisma.payment.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          order: { select: { orderNumber: true } },
        },
      }),
      prisma.systemSetting.findMany({
        where: { group: { in: ["COMMISSION", "DELIVERY"] } },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: { settlements, payments, settings },
    });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireRole(["ADMIN", "SUPER_ADMIN"]);
    const { settlementId, status } = await req.json();

    const updated = await prisma.settlement.update({
      where: { id: settlementId },
      data: {
        status: status as SettlementStatus,
        ...(status === "PAID" ? { paidAt: new Date() } : {}),
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: "UPDATE_SETTLEMENT",
        entity: "Settlement",
        entityId: settlementId,
        details: { status },
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return handleAuthError(error);
  }
}
