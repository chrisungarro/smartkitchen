import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireRole, handleAuthError } from "@/lib/rbac";

export async function GET() {
  try {
    const user = await requireRole(["RIDER", "ADMIN", "SUPER_ADMIN"]);
    const rider = await prisma.rider.findUnique({
      where: { userId: user.id },
      include: {
        settlements: { orderBy: { createdAt: "desc" }, take: 20 },
      },
    });

    if (!rider) {
      return NextResponse.json(
        { success: false, error: "Rider profile not found" },
        { status: 404 }
      );
    }

    const [offers, activeDeliveries, history] = await Promise.all([
      prisma.dispatchLog.findMany({
        where: {
          riderId: rider.id,
          status: "OFFERED",
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
        include: {
          order: {
            include: {
              restaurant: {
                select: {
                  name: true,
                  address: true,
                  city: true,
                  latitude: true,
                  longitude: true,
                  phone: true,
                },
              },
              items: true,
            },
          },
        },
        orderBy: { offeredAt: "desc" },
      }),
      prisma.order.findMany({
        where: {
          riderId: rider.id,
          status: { in: ["CONFIRMED", "PREPARING", "READY_FOR_PICKUP", "PICKED_UP", "IN_TRANSIT"] },
        },
        include: {
          restaurant: {
            select: {
              name: true,
              address: true,
              city: true,
              latitude: true,
              longitude: true,
              phone: true,
            },
          },
          customer: {
            include: {
              user: { select: { firstName: true, lastName: true, phone: true } },
            },
          },
          items: true,
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.order.findMany({
        where: {
          riderId: rider.id,
          status: { in: ["DELIVERED", "CANCELLED"] },
        },
        include: {
          restaurant: { select: { name: true, address: true } },
        },
        orderBy: { updatedAt: "desc" },
        take: 50,
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        rider,
        offers,
        activeDeliveries,
        history,
      },
    });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireRole(["RIDER", "ADMIN", "SUPER_ADMIN"]);
    const rider = await prisma.rider.findUnique({
      where: { userId: user.id },
    });

    if (!rider) {
      return NextResponse.json(
        { success: false, error: "Rider profile not found" },
        { status: 404 }
      );
    }

    const body = await req.json();

    // Optional live location history log
    if (
      typeof body.currentLatitude === "number" &&
      typeof body.currentLongitude === "number"
    ) {
      await prisma.riderLocation.create({
        data: {
          riderId: rider.id,
          latitude: body.currentLatitude,
          longitude: body.currentLongitude,
        },
      });
    }

    // Optional payout withdrawal request
    if (body.requestPayoutAmount) {
      const amount = Number(body.requestPayoutAmount);
      if (amount <= 0 || amount > Number(rider.walletBalance)) {
        return NextResponse.json(
          { success: false, error: "Invalid payout amount" },
          { status: 400 }
        );
      }

      const [updatedRider, settlement] = await prisma.$transaction([
        prisma.rider.update({
          where: { id: rider.id },
          data: { walletBalance: { decrement: amount } },
        }),
        prisma.settlement.create({
          data: {
            riderId: rider.id,
            amount,
            fee: 0,
            netAmount: amount,
            status: "PENDING",
            reference: `RDR-${Date.now().toString(36).toUpperCase()}`,
            periodStart: new Date(),
            periodEnd: new Date(),
          },
        }),
      ]);

      return NextResponse.json({
        success: true,
        data: { rider: updatedRider, settlement },
      });
    }

    const updated = await prisma.rider.update({
      where: { id: rider.id },
      data: {
        ...(body.isOnline !== undefined
          ? { isOnline: Boolean(body.isOnline) }
          : {}),
        ...(body.isAvailable !== undefined
          ? { isAvailable: Boolean(body.isAvailable) }
          : {}),
        ...(body.currentLatitude !== undefined
          ? {
              currentLatitude: Number(body.currentLatitude),
              lastLocationUpdate: new Date(),
            }
          : {}),
        ...(body.currentLongitude !== undefined
          ? {
              currentLongitude: Number(body.currentLongitude),
              lastLocationUpdate: new Date(),
            }
          : {}),
        ...(body.vehicleType !== undefined
          ? { vehicleType: body.vehicleType }
          : {}),
        ...(body.vehiclePlate !== undefined
          ? { vehiclePlate: body.vehiclePlate }
          : {}),
        ...(body.vehicleModel !== undefined
          ? { vehicleModel: body.vehicleModel }
          : {}),
        ...(body.licenseNumber !== undefined
          ? { licenseNumber: body.licenseNumber }
          : {}),
        ...(body.serviceArea !== undefined
          ? { serviceArea: body.serviceArea }
          : {}),
        ...(body.documents !== undefined ? { documents: body.documents } : {}),
        ...(body.bankDetails !== undefined
          ? { bankDetails: body.bankDetails }
          : {}),
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return handleAuthError(error);
  }
}
