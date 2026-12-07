import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { calculateDistance } from "@/lib/utils";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim() || "";
    const cuisine = searchParams.get("cuisine")?.trim() || "";
    const minRating = parseFloat(searchParams.get("minRating") || "0");
    const maxDeliveryTime = parseInt(
      searchParams.get("maxDeliveryTime") || "0",
      10
    );
    const maxPrice = parseFloat(searchParams.get("maxPrice") || "0");
    const sortBy = searchParams.get("sortBy") || "rating";
    const userLat = parseFloat(searchParams.get("lat") || "0");
    const userLng = parseFloat(searchParams.get("lng") || "0");

    const restaurants = await prisma.restaurant.findMany({
      where: {
        isActive: true,
        isVerified: true,
        ...(minRating > 0 ? { rating: { gte: minRating } } : {}),
        ...(maxDeliveryTime > 0
          ? { averageDeliveryTime: { lte: maxDeliveryTime } }
          : {}),
        ...(cuisine ? { cuisine: { has: cuisine } } : {}),
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { description: { contains: q, mode: "insensitive" } },
                { cuisine: { has: q } },
                {
                  menuItems: {
                    some: {
                      name: { contains: q, mode: "insensitive" },
                      isAvailable: true,
                    },
                  },
                },
              ],
            }
          : {}),
        ...(maxPrice > 0
          ? {
              menuItems: {
                some: {
                  price: { lte: maxPrice },
                  isAvailable: true,
                },
              },
            }
          : {}),
      },
      include: {
        _count: { select: { menuItems: true } },
      },
    });

    const formatted = restaurants.map((r) => {
      const distanceKm =
        userLat && userLng
          ? calculateDistance(userLat, userLng, r.latitude, r.longitude)
          : undefined;
      return {
        id: r.id,
        name: r.name,
        slug: r.slug,
        description: r.description,
        logo: r.logo,
        coverImage: r.coverImage,
        address: r.address,
        city: r.city,
        state: r.state,
        cuisine: r.cuisine,
        averageDeliveryTime: r.averageDeliveryTime,
        minimumOrder: Number(r.minimumOrder),
        rating: r.rating,
        totalRatings: r.totalRatings,
        isOpen: r.isOpen,
        distanceKm,
        menuCount: r._count.menuItems,
      };
    });

    formatted.sort((a, b) => {
      if (sortBy === "deliveryTime") {
        return a.averageDeliveryTime - b.averageDeliveryTime;
      }
      if (sortBy === "distance" && a.distanceKm !== undefined && b.distanceKm !== undefined) {
        return a.distanceKm - b.distanceKm;
      }
      if (sortBy === "price") {
        return a.minimumOrder - b.minimumOrder;
      }
      return b.rating - a.rating;
    });

    return NextResponse.json({ success: true, data: formatted });
  } catch (error) {
    console.error("GET /api/restaurants error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load restaurants" },
      { status: 500 }
    );
  }
}
