import prisma from "@/lib/db";
import { calculateDistance, estimateDeliveryTime } from "@/lib/utils";
import { RIDER_ACCEPT_TIMEOUT } from "@/lib/constants";
import { DispatchStatus } from "@prisma/client";
import { sendNotification } from "@/lib/notifications";

interface ScoredRider {
  riderId: string;
  userId: string;
  score: number;
  distanceKm: number;
  etaMinutes: number;
}

/**
 * Intelligent Dispatch Engine
 * Scores online, verified, available riders by distance to pickup,
 * current workload, rating, service area, and order priority.
 */
export async function autoDispatchOrder(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      restaurant: true,
      dispatchLogs: true,
    },
  });

  if (!order || order.riderId) {
    return { assigned: false, reason: "Order already assigned or missing" };
  }

  // Expire any stale OFFERED logs for this order
  await prisma.dispatchLog.updateMany({
    where: {
      orderId: order.id,
      status: DispatchStatus.OFFERED,
      expiresAt: { lt: new Date() },
    },
    data: {
      status: DispatchStatus.TIMED_OUT,
      respondedAt: new Date(),
      reason: "Accept countdown expired",
    },
  });

  // Skip riders who already rejected or timed out for this order
  const excludedRiderIds = new Set(
    order.dispatchLogs
      .filter((l) => l.status === "REJECTED" || l.status === "TIMED_OUT" || l.status === "OFFERED")
      .map((l) => l.riderId)
  );

  const candidates = await prisma.rider.findMany({
    where: {
      isOnline: true,
      isAvailable: true,
      verificationStatus: "APPROVED",
      id: { notIn: Array.from(excludedRiderIds) },
    },
    include: {
      user: { select: { id: true, firstName: true, phone: true } },
    },
  });

  const scored: ScoredRider[] = candidates
    .filter((r) => r.currentWorkload < r.maxWorkload)
    .map((r) => {
      const rLat = r.currentLatitude ?? order.restaurant.latitude;
      const rLng = r.currentLongitude ?? order.restaurant.longitude;
      const distanceKm = calculateDistance(
        rLat,
        rLng,
        order.restaurant.latitude,
        order.restaurant.longitude
      );
      const etaMinutes = estimateDeliveryTime(distanceKm);

      // Composite score (higher is better)
      const distanceScore = Math.max(0, 50 - distanceKm * 3);
      const workloadScore = (r.maxWorkload - r.currentWorkload) * 15;
      const ratingScore = r.rating * 6;
      const priorityBonus = order.priority > 1 ? 10 : 0;
      const areaBonus =
        r.serviceArea &&
        r.serviceArea.toLowerCase().includes(order.restaurant.city.toLowerCase())
          ? 10
          : 0;

      return {
        riderId: r.id,
        userId: r.userId,
        score: Number(
          (
            distanceScore +
            workloadScore +
            ratingScore +
            priorityBonus +
            areaBonus
          ).toFixed(2)
        ),
        distanceKm: Number(distanceKm.toFixed(2)),
        etaMinutes,
      };
    })
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) {
    return { assigned: false, reason: "No eligible online riders nearby" };
  }

  const best = scored[0];
  const attempt = order.dispatchLogs.length + 1;
  const expiresAt = new Date(Date.now() + RIDER_ACCEPT_TIMEOUT * 1000);

  const log = await prisma.dispatchLog.create({
    data: {
      orderId: order.id,
      riderId: best.riderId,
      status: DispatchStatus.OFFERED,
      score: best.score,
      distanceKm: best.distanceKm,
      attempt,
      expiresAt,
    },
  });

  await sendNotification({
    userId: best.userId,
    type: "DISPATCH_OFFER",
    title: `New Delivery Job: ${order.orderNumber}`,
    message: `Pickup at ${order.restaurant.name} (${best.distanceKm} km away). Accept within ${RIDER_ACCEPT_TIMEOUT}s.`,
    data: { orderId: order.id, dispatchLogId: log.id },
  });

  return {
    assigned: true,
    dispatchLog: log,
    candidate: best,
  };
}
