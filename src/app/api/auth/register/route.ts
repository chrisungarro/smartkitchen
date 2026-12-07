import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/db";
import { registerSchema } from "@/lib/validations";
import { slugify } from "@/lib/utils";
import { UserRole } from "@prisma/client";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid input",
        },
        { status: 400 }
      );
    }

    const { firstName, lastName, email, phone, password, role } = parsed.data;
    const normalizedEmail = email.toLowerCase();

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: normalizedEmail },
          ...(phone ? [{ phone }] : []),
        ],
      },
    });

    if (existingUser) {
      return NextResponse.json(
        {
          success: false,
          error:
            existingUser.email === normalizedEmail
              ? "An account with this email already exists"
              : "An account with this phone number already exists",
        },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          email: normalizedEmail,
          phone: phone || null,
          passwordHash,
          firstName,
          lastName,
          role: role as UserRole,
        },
      });

      if (role === "CUSTOMER") {
        await tx.customer.create({
          data: { userId: createdUser.id },
        });
      } else if (role === "RESTAURANT") {
        const baseSlug = slugify(`${firstName}-${lastName}-kitchen`);
        await tx.restaurant.create({
          data: {
            userId: createdUser.id,
            name: `${firstName}'s Kitchen`,
            slug: `${baseSlug}-${Date.now().toString(36)}`,
            address: "Pending setup",
            city: "Lagos",
            state: "Lagos",
            latitude: 6.5244,
            longitude: 3.3792,
            phone: phone || "",
            email: normalizedEmail,
            cuisine: ["Nigerian"],
            openingHours: {
              monday: { open: "08:00", close: "22:00", isClosed: false },
              tuesday: { open: "08:00", close: "22:00", isClosed: false },
              wednesday: { open: "08:00", close: "22:00", isClosed: false },
              thursday: { open: "08:00", close: "22:00", isClosed: false },
              friday: { open: "08:00", close: "22:00", isClosed: false },
              saturday: { open: "09:00", close: "22:00", isClosed: false },
              sunday: { open: "10:00", close: "21:00", isClosed: false },
            },
          },
        });
      } else if (role === "RIDER") {
        await tx.rider.create({
          data: {
            userId: createdUser.id,
            vehicleType: "MOTORCYCLE",
          },
        });
      }

      await tx.notification.create({
        data: {
          userId: createdUser.id,
          type: "SYSTEM",
          title: "Welcome to Smart Kitchen!",
          message:
            role === "CUSTOMER"
              ? "Your account is ready. Explore restaurants near you!"
              : "Your partner account has been created. Complete your profile & KYC verification.",
        },
      });

      return createdUser;
    });

    return NextResponse.json(
      {
        success: true,
        message: "Account created successfully",
        data: {
          id: user.id,
          email: user.email,
          role: user.role,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to register account" },
      { status: 500 }
    );
  }
}
