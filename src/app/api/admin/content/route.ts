import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireRole, handleAuthError } from "@/lib/rbac";
import { DiscountType } from "@prisma/client";

export async function GET() {
  try {
    await requireRole(["ADMIN", "SUPER_ADMIN"]);
    const [banners, coupons, pages] = await Promise.all([
      prisma.banner.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.coupon.findMany({ orderBy: { createdAt: "desc" } }),
      prisma.staticPage.findMany({ orderBy: { updatedAt: "desc" } }),
    ]);
    return NextResponse.json({
      success: true,
      data: { banners, coupons, pages },
    });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireRole(["ADMIN", "SUPER_ADMIN"]);
    const body = await req.json();

    if (body.type === "BANNER") {
      const banner = await prisma.banner.create({
        data: {
          title: body.title,
          subtitle: body.subtitle,
          image: body.image,
          link: body.link || "/restaurants",
        },
      });
      return NextResponse.json({ success: true, data: banner }, { status: 201 });
    }

    if (body.type === "COUPON") {
      const coupon = await prisma.coupon.create({
        data: {
          code: body.code.toUpperCase(),
          description: body.description,
          discountType:
            (body.discountType as DiscountType) || DiscountType.PERCENTAGE,
          discountValue: Number(body.discountValue),
          minOrder: body.minOrder ? Number(body.minOrder) : null,
          startsAt: new Date(),
          endsAt: new Date(Date.now() + 60 * 86400000),
        },
      });
      return NextResponse.json({ success: true, data: coupon }, { status: 201 });
    }

    if (body.type === "PAGE") {
      const page = await prisma.staticPage.upsert({
        where: { slug: body.slug },
        update: { title: body.title, content: body.content },
        create: {
          slug: body.slug,
          title: body.title,
          content: body.content,
        },
      });
      return NextResponse.json({ success: true, data: page }, { status: 201 });
    }

    return NextResponse.json(
      { success: false, error: "Invalid content type" },
      { status: 400 }
    );
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await requireRole(["ADMIN", "SUPER_ADMIN"]);
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type");
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ success: false }, { status: 400 });

    if (type === "BANNER") await prisma.banner.delete({ where: { id } });
    if (type === "COUPON") await prisma.coupon.delete({ where: { id } });
    if (type === "PAGE") await prisma.staticPage.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleAuthError(error);
  }
}
