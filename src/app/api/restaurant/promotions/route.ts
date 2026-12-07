import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireRole, handleAuthError } from "@/lib/rbac";
import { DiscountType } from "@prisma/client";

export async function POST(req: NextRequest) {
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

    const body = await req.json();
    const promo = await prisma.promotion.create({
      data: {
        restaurantId: restaurant.id,
        title: body.title,
        description: body.description,
        discountType: (body.discountType as DiscountType) || DiscountType.PERCENTAGE,
        discountValue: Number(body.discountValue),
        minOrder: body.minOrder ? Number(body.minOrder) : null,
        startsAt: new Date(body.startsAt || Date.now()),
        endsAt: new Date(
          body.endsAt || Date.now() + 30 * 24 * 60 * 60 * 1000
        ),
      },
    });

    return NextResponse.json({ success: true, data: promo }, { status: 201 });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function DELETE(req: NextRequest) {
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

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (id) {
      await prisma.promotion.deleteMany({
        where: { id, restaurantId: restaurant.id },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleAuthError(error);
  }
}
