import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireRole, handleAuthError } from "@/lib/rbac";

export async function GET() {
  try {
    await requireRole(["ADMIN", "SUPER_ADMIN"]);

    const [
      totalUsers,
      activeUsers,
      totalRestaurants,
      pendingRestaurants,
      totalRiders,
      onlineRiders,
      pendingRiders,
      orders,
      topRestaurants,
      topRiders,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { isActive: true, isSuspended: false } }),
      prisma.restaurant.count(),
      prisma.restaurant.count({ where: { verificationStatus: "PENDING" } }),
      prisma.rider.count(),
      prisma.rider.count({ where: { isOnline: true } }),
      prisma.rider.count({ where: { verificationStatus: "PENDING" } }),
      prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        take: 200,
      }),
      prisma.restaurant.findMany({
        orderBy: { rating: "desc" },
        take: 5,
        select: {
          id: true,
          name: true,
          rating: true,
          totalRatings: true,
          _count: { select: { orders: true } },
        },
      }),
      prisma.rider.findMany({
        orderBy: { totalDeliveries: "desc" },
        take: 5,
        include: {
          user: { select: { firstName: true, lastName: true } },
        },
      }),
    ]);

    const deliveredOrders = orders.filter((o) => o.status === "DELIVERED");
    const totalRevenue = deliveredOrders.reduce(
      (sum, o) => sum + Number(o.total),
      0
    );
    const totalCommission = deliveredOrders.reduce(
      (sum, o) => sum + Number(o.commissionAmount),
      0
    );

    // Build 7-day chart
    const dailyMap = new Map<
      string,
      { day: string; revenue: number; orders: number; avgDeliveryMins: number }
    >();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const day = d.toLocaleDateString("en-NG", { weekday: "short" });
      dailyMap.set(day, { day, revenue: 0, orders: 0, avgDeliveryMins: 28 });
    }

    for (const o of orders) {
      const day = new Date(o.createdAt).toLocaleDateString("en-NG", {
        weekday: "short",
      });
      if (dailyMap.has(day)) {
        const entry = dailyMap.get(day)!;
        entry.orders += 1;
        if (o.status === "DELIVERED") {
          entry.revenue += Number(o.total);
        }
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        kpis: {
          totalUsers,
          activeUsers,
          totalRestaurants,
          pendingRestaurants,
          totalRiders,
          onlineRiders,
          pendingRiders,
          totalOrders: orders.length,
          activeOrders: orders.filter((o) =>
            [
              "PENDING",
              "CONFIRMED",
              "PREPARING",
              "READY_FOR_PICKUP",
              "PICKED_UP",
              "IN_TRANSIT",
            ].includes(o.status)
          ).length,
          totalRevenue,
          totalCommission,
        },
        charts: Array.from(dailyMap.values()),
        topRestaurants,
        topRiders,
      },
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
