import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireRole, handleAuthError } from "@/lib/rbac";

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireRole(["RESTAURANT", "ADMIN", "SUPER_ADMIN"]);
    const restaurant = await prisma.restaurant.findUnique({
      where: { userId: user.id },
    });
    if (!restaurant) {
      return NextResponse.json(
        { success: false, error: "Restaurant not found" },
        { status: 404 }
      );
    }

    const { reviewId, response } = await req.json();
    const existing = await prisma.review.findFirst({
      where: { id: reviewId, restaurantId: restaurant.id },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Review not found" },
        { status: 404 }
      );
    }

    const updated = await prisma.review.update({
      where: { id: reviewId },
      data: {
        response,
        respondedAt: new Date(),
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return handleAuthError(error);
  }
}
