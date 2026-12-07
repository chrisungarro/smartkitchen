import { notFound } from "next/navigation";
import prisma from "@/lib/db";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import {
  RestaurantMenuClient,
  MenuOptionGroup,
} from "@/components/customer/restaurant-menu-client";

export const dynamic = "force-dynamic";

export default async function RestaurantDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const restaurant = await prisma.restaurant.findUnique({
    where: { slug },
    include: {
      menuCategories: {
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
        include: {
          items: {
            orderBy: { createdAt: "asc" },
          },
        },
      },
      reviews: {
        where: { targetType: "RESTAURANT" },
        orderBy: { createdAt: "desc" },
        take: 10,
        include: {
          user: { select: { firstName: true, lastName: true } },
        },
      },
    },
  });

  if (!restaurant) {
    notFound();
  }

  const formattedCategories = restaurant.menuCategories.map((cat) => ({
    id: cat.id,
    name: cat.name,
    description: cat.description,
    items: cat.items.map((item) => ({
      id: item.id,
      name: item.name,
      description: item.description,
      price: Number(item.price),
      discountPrice: item.discountPrice ? Number(item.discountPrice) : null,
      image: item.image,
      isAvailable: item.isAvailable,
      preparationTime: item.preparationTime,
      options: (item.options as unknown as MenuOptionGroup[]) || null,
    })),
  }));

  const formattedReviews = restaurant.reviews.map((rev) => ({
    id: rev.id,
    rating: rev.rating,
    comment: rev.comment,
    response: rev.response,
    userName: `${rev.user.firstName} ${rev.user.lastName}`,
    createdAt: rev.createdAt.toISOString(),
  }));

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <RestaurantMenuClient
          restaurant={{
            id: restaurant.id,
            name: restaurant.name,
            description: restaurant.description,
            logo: restaurant.logo,
            coverImage: restaurant.coverImage,
            address: restaurant.address,
            city: restaurant.city,
            cuisine: restaurant.cuisine,
            averageDeliveryTime: restaurant.averageDeliveryTime,
            minimumOrder: Number(restaurant.minimumOrder),
            rating: restaurant.rating,
            totalRatings: restaurant.totalRatings,
            isOpen: restaurant.isOpen,
          }}
          categories={formattedCategories}
          reviews={formattedReviews}
        />
      </main>
      <Footer />
    </div>
  );
}
