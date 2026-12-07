import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireRole, handleAuthError } from "@/lib/rbac";
import { UserRole, VerificationStatus } from "@prisma/client";

export async function GET() {
  try {
    await requireRole(["ADMIN", "SUPER_ADMIN"]);

    const [users, restaurants, riders] = await Promise.all([
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          email: true,
          phone: true,
          firstName: true,
          lastName: true,
          role: true,
          isActive: true,
          isSuspended: true,
          suspendReason: true,
          createdAt: true,
        },
        take: 100,
      }),
      prisma.restaurant.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { email: true, firstName: true, lastName: true } },
        },
      }),
      prisma.rider.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          user: {
            select: { email: true, phone: true, firstName: true, lastName: true },
          },
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: { users, restaurants, riders },
    });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireRole(["ADMIN", "SUPER_ADMIN"]);
    const body = await req.json();
    const { action, targetId, reason, status, role } = body;

    if (action === "SUSPEND_USER") {
      const updated = await prisma.user.update({
        where: { id: targetId },
        data: {
          isSuspended: true,
          suspendReason: reason || "Suspended by administrator",
        },
      });
      await prisma.auditLog.create({
        data: {
          userId: admin.id,
          action: "SUSPEND_USER",
          entity: "User",
          entityId: targetId,
          details: { reason },
        },
      });
      return NextResponse.json({ success: true, data: updated });
    }

    if (action === "UNSUSPEND_USER") {
      const updated = await prisma.user.update({
        where: { id: targetId },
        data: { isSuspended: false, suspendReason: null },
      });
      await prisma.auditLog.create({
        data: {
          userId: admin.id,
          action: "UNSUSPEND_USER",
          entity: "User",
          entityId: targetId,
        },
      });
      return NextResponse.json({ success: true, data: updated });
    }

    if (action === "UPDATE_ROLE") {
      const updated = await prisma.user.update({
        where: { id: targetId },
        data: { role: role as UserRole },
      });
      await prisma.auditLog.create({
        data: {
          userId: admin.id,
          action: "UPDATE_ROLE",
          entity: "User",
          entityId: targetId,
          details: { role },
        },
      });
      return NextResponse.json({ success: true, data: updated });
    }

    if (action === "VERIFY_RESTAURANT") {
      const verStatus = status as VerificationStatus;
      const updated = await prisma.restaurant.update({
        where: { id: targetId },
        data: {
          verificationStatus: verStatus,
          isVerified: verStatus === VerificationStatus.APPROVED,
        },
      });
      await prisma.auditLog.create({
        data: {
          userId: admin.id,
          action: "VERIFY_RESTAURANT",
          entity: "Restaurant",
          entityId: targetId,
          details: { status: verStatus },
        },
      });
      return NextResponse.json({ success: true, data: updated });
    }

    if (action === "VERIFY_RIDER") {
      const verStatus = status as VerificationStatus;
      const updated = await prisma.rider.update({
        where: { id: targetId },
        data: { verificationStatus: verStatus },
      });
      await prisma.auditLog.create({
        data: {
          userId: admin.id,
          action: "VERIFY_RIDER",
          entity: "Rider",
          entityId: targetId,
          details: { status: verStatus },
        },
      });
      return NextResponse.json({ success: true, data: updated });
    }

    return NextResponse.json(
      { success: false, error: "Unsupported action" },
      { status: 400 }
    );
  } catch (error) {
    return handleAuthError(error);
  }
}
