import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/db";
import { requireRole, handleAuthError } from "@/lib/rbac";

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

    const { firstName, lastName, email, role } = await req.json();
    const normalizedEmail = email.toLowerCase();

    let staffUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!staffUser) {
      const passwordHash = await bcrypt.hash("StaffPass123!", 12);
      staffUser = await prisma.user.create({
        data: {
          email: normalizedEmail,
          firstName,
          lastName,
          passwordHash,
          role: "RESTAURANT",
        },
      });
    }

    const member = await prisma.restaurantStaff.create({
      data: {
        restaurantId: restaurant.id,
        userId: staffUser.id,
        role: role || "STAFF",
        permissions: ["VIEW_ORDERS", "UPDATE_MENU"],
      },
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });

    return NextResponse.json({ success: true, data: member }, { status: 201 });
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
      await prisma.restaurantStaff.deleteMany({
        where: { id, restaurantId: restaurant.id },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleAuthError(error);
  }
}
