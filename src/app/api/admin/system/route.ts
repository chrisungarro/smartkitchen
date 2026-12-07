import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireRole, handleAuthError } from "@/lib/rbac";

export async function GET() {
  try {
    await requireRole(["ADMIN", "SUPER_ADMIN"]);
    const [auditLogs, errorLogs, settings, riders] = await Promise.all([
      prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
        include: {
          user: { select: { email: true, firstName: true, lastName: true } },
        },
      }),
      prisma.errorLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      prisma.systemSetting.findMany({
        orderBy: { group: "asc" },
      }),
      prisma.rider.findMany({
        where: { isOnline: true },
        include: {
          user: { select: { firstName: true, lastName: true, phone: true } },
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        health: {
          status: "HEALTHY",
          database: "CONNECTED",
          uptimeSeconds: Math.floor(process.uptime()),
          timestamp: new Date().toISOString(),
        },
        auditLogs,
        errorLogs,
        settings,
        onlineRiders: riders,
      },
    });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireRole(["ADMIN", "SUPER_ADMIN"]);
    const body = await req.json();

    if (body.errorLogId) {
      await prisma.errorLog.update({
        where: { id: body.errorLogId },
        data: { resolved: true },
      });
      return NextResponse.json({ success: true });
    }

    if (body.key) {
      const updated = await prisma.systemSetting.upsert({
        where: { key: body.key },
        update: {
          value: body.value,
          updatedBy: admin.id,
        },
        create: {
          key: body.key,
          value: body.value,
          group: body.group || "GENERAL",
          updatedBy: admin.id,
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: admin.id,
          action: "UPDATE_SYSTEM_SETTING",
          entity: "SystemSetting",
          entityId: updated.id,
          details: { key: body.key, value: body.value },
        },
      });

      return NextResponse.json({ success: true, data: updated });
    }

    return NextResponse.json(
      { success: false, error: "Invalid request" },
      { status: 400 }
    );
  } catch (error) {
    return handleAuthError(error);
  }
}
