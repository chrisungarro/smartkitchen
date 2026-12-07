import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireRole, handleAuthError } from "@/lib/rbac";

async function getOwnedRestaurant(userId: string) {
  return prisma.restaurant.findUnique({
    where: { userId },
  });
}

export async function GET() {
  try {
    const user = await requireRole(["RESTAURANT", "ADMIN", "SUPER_ADMIN"]);
    const restaurant = await prisma.restaurant.findUnique({
      where: { userId: user.id },
      include: {
        settlements: { orderBy: { createdAt: "desc" }, take: 20 },
        promotions: { orderBy: { createdAt: "desc" } },
        reviews: {
          orderBy: { createdAt: "desc" },
          include: { user: { select: { firstName: true, lastName: true } } },
        },
        staff: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                phone: true,
              },
            },
          },
        },
      },
    });

    if (!restaurant) {
      return NextResponse.json(
        { success: false, error: "Restaurant profile not found" },
        { status: 404 }
      );
    }

    const orders = await prisma.order.findMany({
      where: { restaurantId: restaurant.id },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    const delivered = orders.filter((o) => o.status === "DELIVERED");
    const totalSales = delivered.reduce((sum, o) => sum + Number(o.subtotal), 0);
    const totalCommission = delivered.reduce(
      (sum, o) => sum + Number(o.commissionAmount),
      0
    );
    const netEarnings = totalSales - totalCommission;

    // Daily chart data (last 7 days)
    const chartMap = new Map<string, { revenue: number; orders: number }>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = d.toLocaleDateString("en-NG", { weekday: "short" });
      chartMap.set(key, { revenue: 0, orders: 0 });
    }
    for (const o of orders) {
      const key = new Date(o.createdAt).toLocaleDateString("en-NG", {
        weekday: "short",
      });
      if (chartMap.has(key)) {
        const entry = chartMap.get(key)!;
        entry.orders += 1;
        if (o.status === "DELIVERED") {
          entry.revenue += Number(o.subtotal);
        }
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        restaurant,
        analytics: {
          totalOrders: orders.length,
          pendingOrders: orders.filter((o) => o.status === "PENDING").length,
          activeOrders: orders.filter((o) =>
            ["CONFIRMED", "PREPARING", "READY_FOR_PICKUP"].includes(o.status)
          ).length,
          deliveredOrders: delivered.length,
          totalSales,
          totalCommission,
          netEarnings,
          chart: Array.from(chartMap.entries()).map(([day, val]) => ({
            day,
            revenue: val.revenue,
            orders: val.orders,
          })),
        },
      },
    });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireRole(["RESTAURANT", "ADMIN", "SUPER_ADMIN"]);
    const restaurant = await getOwnedRestaurant(user.id);
    if (!restaurant) {
      return NextResponse.json(
        { success: false, error: "Restaurant not found" },
        { status: 404 }
      );
    }

    const body = await req.json();
    const updated = await prisma.restaurant.update({
      where: { id: restaurant.id },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.description !== undefined
          ? { description: body.description }
          : {}),
        ...(body.address !== undefined ? { address: body.address } : {}),
        ...(body.city !== undefined ? { city: body.city } : {}),
        ...(body.state !== undefined ? { state: body.state } : {}),
        ...(body.phone !== undefined ? { phone: body.phone } : {}),
        ...(body.logo !== undefined ? { logo: body.logo } : {}),
        ...(body.coverImage !== undefined
          ? { coverImage: body.coverImage }
          : {}),
        ...(body.cuisine !== undefined ? { cuisine: body.cuisine } : {}),
        ...(body.deliveryRadius !== undefined
          ? { deliveryRadius: Number(body.deliveryRadius) }
          : {}),
        ...(body.minimumOrder !== undefined
          ? { minimumOrder: Number(body.minimumOrder) }
          : {}),
        ...(body.isOpen !== undefined ? { isOpen: Boolean(body.isOpen) } : {}),
        ...(body.openingHours !== undefined
          ? { openingHours: body.openingHours }
          : {}),
        ...(body.kycDocuments !== undefined
          ? { kycDocuments: body.kycDocuments }
          : {}),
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
