import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireRole, handleAuthError } from "@/lib/rbac";

export async function GET() {
  try {
    const user = await requireRole(["RESTAURANT", "ADMIN", "SUPER_ADMIN"]);
    const restaurant = await prisma.restaurant.findUnique({
      where: { userId: user.id },
      include: {
        menuCategories: {
          orderBy: { sortOrder: "asc" },
          include: {
            items: { orderBy: { createdAt: "desc" } },
          },
        },
      },
    });

    if (!restaurant) {
      return NextResponse.json(
        { success: false, error: "Restaurant not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: restaurant.menuCategories,
    });
  } catch (error) {
    return handleAuthError(error);
  }
}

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

    if (body.type === "CATEGORY") {
      const category = await prisma.menuCategory.create({
        data: {
          restaurantId: restaurant.id,
          name: body.name,
          description: body.description,
          sortOrder: Number(body.sortOrder || 0),
        },
      });
      return NextResponse.json({ success: true, data: category }, { status: 201 });
    }

    const item = await prisma.menuItem.create({
      data: {
        restaurantId: restaurant.id,
        categoryId: body.categoryId,
        name: body.name,
        description: body.description,
        price: Number(body.price),
        discountPrice: body.discountPrice ? Number(body.discountPrice) : null,
        image: body.image || null,
        preparationTime: Number(body.preparationTime || 15),
        isAvailable: body.isAvailable ?? true,
        isFeatured: body.isFeatured ?? false,
      },
    });

    return NextResponse.json({ success: true, data: item }, { status: 201 });
  } catch (error) {
    return handleAuthError(error);
  }
}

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

    const body = await req.json();
    const { itemId, ...updates } = body;

    const existing = await prisma.menuItem.findFirst({
      where: { id: itemId, restaurantId: restaurant.id },
    });
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Menu item not found" },
        { status: 404 }
      );
    }

    const updated = await prisma.menuItem.update({
      where: { id: itemId },
      data: {
        ...(updates.name !== undefined ? { name: updates.name } : {}),
        ...(updates.description !== undefined
          ? { description: updates.description }
          : {}),
        ...(updates.price !== undefined ? { price: Number(updates.price) } : {}),
        ...(updates.discountPrice !== undefined
          ? {
              discountPrice: updates.discountPrice
                ? Number(updates.discountPrice)
                : null,
            }
          : {}),
        ...(updates.image !== undefined ? { image: updates.image } : {}),
        ...(updates.isAvailable !== undefined
          ? { isAvailable: Boolean(updates.isAvailable) }
          : {}),
        ...(updates.isFeatured !== undefined
          ? { isFeatured: Boolean(updates.isFeatured) }
          : {}),
      },
    });

    return NextResponse.json({ success: true, data: updated });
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
    const itemId = searchParams.get("itemId");
    const categoryId = searchParams.get("categoryId");

    if (itemId) {
      await prisma.menuItem.deleteMany({
        where: { id: itemId, restaurantId: restaurant.id },
      });
    } else if (categoryId) {
      await prisma.menuCategory.deleteMany({
        where: { id: categoryId, restaurantId: restaurant.id },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleAuthError(error);
  }
}
