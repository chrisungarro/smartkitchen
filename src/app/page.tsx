import Link from "next/link";
import prisma from "@/lib/db";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { RestaurantCard } from "@/components/customer/restaurant-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CUISINES } from "@/lib/constants";
import { formatCurrency } from "@/lib/utils";
import {
  Search,
  MapPin,
  Clock,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Flame,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [restaurants, featuredItems, banners] = await Promise.all([
    prisma.restaurant.findMany({
      where: { isActive: true, isVerified: true },
      orderBy: { rating: "desc" },
      take: 6,
    }),
    prisma.menuItem.findMany({
      where: { isAvailable: true, isFeatured: true },
      include: {
        restaurant: { select: { name: true, slug: true } },
      },
      take: 4,
    }),
    prisma.banner.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      take: 1,
    }),
  ]);

  const heroBanner = banners[0];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-orange-50 via-background to-amber-50/50 dark:from-neutral-950 dark:via-background dark:to-orange-950/10 py-14 md:py-24 border-b">
          <div className="container mx-auto px-4 grid lg:grid-cols-2 gap-10 items-center">
            <div className="space-y-6">
              <Badge className="bg-primary/10 text-primary hover:bg-primary/15 border-primary/20 px-3 py-1 text-xs font-semibold">
                <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                {heroBanner?.subtitle || "Use code WELCOME20 for 20% off your first order"}
              </Badge>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
                Delicious food,{" "}
                <span className="text-primary">delivered smart</span> &amp; fast.
              </h1>

              <p className="text-base sm:text-lg text-muted-foreground max-w-xl">
                Order from top-rated local restaurants, track your dispatch
                rider live on the map, and enjoy hot meals at your doorstep.
              </p>

              {/* Quick Search Form */}
              <form
                action="/restaurants"
                method="GET"
                className="flex flex-col sm:flex-row gap-2.5 max-w-xl bg-card p-2 rounded-2xl border shadow-lg"
              >
                <div className="flex-1 flex items-center gap-2 px-3">
                  <Search className="h-5 w-5 text-muted-foreground shrink-0" />
                  <input
                    name="q"
                    type="text"
                    placeholder="Craving Jollof, Sushi, Pizza..."
                    className="w-full bg-transparent text-sm outline-none py-2"
                  />
                </div>
                <Button type="submit" size="lg" className="rounded-xl shrink-0">
                  Find Food <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </form>

              <div className="flex flex-wrap items-center gap-6 pt-2 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-primary" />
                  25 min avg. delivery
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-primary" />
                  Live GPS tracking
                </span>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-success" />
                  Verified kitchens
                </span>
              </div>
            </div>

            <div className="relative hidden lg:block">
              <div className="relative rounded-3xl overflow-hidden shadow-2xl border aspect-[4/3]">
                <img
                  src={
                    heroBanner?.image ||
                    "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200"
                  }
                  alt="Smart Kitchen Food"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 rounded-2xl bg-background/95 backdrop-blur p-4 flex items-center justify-between shadow-lg">
                  <div>
                    <p className="text-xs font-semibold text-primary uppercase tracking-wider">
                      Trending Now
                    </p>
                    <p className="font-bold text-base">
                      Smoky Party Jollof &amp; Grills
                    </p>
                  </div>
                  <Link href="/restaurants">
                    <Button size="sm">Order Now</Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Cuisine Filter Pills */}
        <section className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold">Browse by Cuisine</h2>
            <Link
              href="/restaurants"
              className="text-sm font-medium text-primary hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-2 no-scrollbar">
            {CUISINES.slice(0, 12).map((cuisine) => (
              <Link
                key={cuisine}
                href={`/restaurants?cuisine=${encodeURIComponent(cuisine)}`}
                className="shrink-0 rounded-full border bg-card px-4 py-2 text-sm font-medium hover:border-primary hover:bg-primary/5 hover:text-primary transition-colors"
              >
                {cuisine}
              </Link>
            ))}
          </div>
        </section>

        {/* Top Rated Restaurants */}
        <section className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">
                Top Restaurants Near You
              </h2>
              <p className="text-sm text-muted-foreground">
                Handpicked kitchens with the fastest delivery and highest ratings
              </p>
            </div>
            <Link href="/restaurants">
              <Button variant="outline" size="sm">
                See All <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            </Link>
          </div>

          {restaurants.length === 0 ? (
            <div className="rounded-2xl border border-dashed p-12 text-center text-muted-foreground">
              No restaurants available yet. Seed the database or register a
              restaurant!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {restaurants.map((r) => (
                <RestaurantCard
                  key={r.id}
                  id={r.id}
                  name={r.name}
                  slug={r.slug}
                  description={r.description}
                  logo={r.logo}
                  coverImage={r.coverImage}
                  city={r.city}
                  cuisine={r.cuisine}
                  averageDeliveryTime={r.averageDeliveryTime}
                  minimumOrder={Number(r.minimumOrder)}
                  rating={r.rating}
                  totalRatings={r.totalRatings}
                  isOpen={r.isOpen}
                />
              ))}
            </div>
          )}
        </section>

        {/* Popular Dishes */}
        {featuredItems.length > 0 && (
          <section className="container mx-auto px-4 py-8">
            <div className="flex items-center gap-2 mb-6">
              <Flame className="h-6 w-6 text-primary" />
              <h2 className="text-2xl font-bold tracking-tight">
                Popular Dishes
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {featuredItems.map((item) => (
                <Link
                  key={item.id}
                  href={`/restaurants/${item.restaurant.slug}`}
                  className="group rounded-xl border bg-card overflow-hidden hover:shadow-md transition-all"
                >
                  <div className="h-40 bg-muted overflow-hidden">
                    <img
                      src={
                        item.image ||
                        "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600"
                      }
                      alt={item.name}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-4 space-y-1">
                    <p className="text-xs text-muted-foreground">
                      {item.restaurant.name}
                    </p>
                    <h3 className="font-semibold text-sm truncate">
                      {item.name}
                    </h3>
                    <p className="font-bold text-primary text-sm">
                      {formatCurrency(Number(item.discountPrice ?? item.price))}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Partner CTA */}
        <section className="container mx-auto px-4 py-12">
          <div className="rounded-3xl bg-gradient-to-r from-neutral-900 to-neutral-800 dark:from-neutral-900 dark:to-neutral-950 text-white p-8 md:p-12 grid md:grid-cols-2 gap-8 items-center">
            <div className="space-y-4">
              <Badge className="bg-primary text-white border-0">
                Grow with Smart Kitchen
              </Badge>
              <h2 className="text-3xl font-bold">
                Own a restaurant or ride with us
              </h2>
              <p className="text-neutral-300 text-sm md:text-base">
                Reach thousands of hungry customers or earn competitive payouts
                delivering orders with our intelligent dispatch system.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link href="/register">
                  <Button size="lg">Become a Partner</Button>
                </Link>
                <Link href="/restaurants">
                  <Button
                    size="lg"
                    variant="outline"
                    className="bg-transparent text-white border-white/30 hover:bg-white/10"
                  >
                    Order Food
                  </Button>
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 text-center">
              <div className="rounded-2xl bg-white/5 p-5 border border-white/10">
                <p className="text-3xl font-bold text-primary">25m</p>
                <p className="text-xs text-neutral-300 mt-1">Avg. Delivery</p>
              </div>
              <div className="rounded-2xl bg-white/5 p-5 border border-white/10">
                <p className="text-3xl font-bold text-secondary">99.2%</p>
                <p className="text-xs text-neutral-300 mt-1">Order Accuracy</p>
              </div>
              <div className="rounded-2xl bg-white/5 p-5 border border-white/10">
                <p className="text-3xl font-bold text-success">24/7</p>
                <p className="text-xs text-neutral-300 mt-1">Smart Dispatch</p>
              </div>
              <div className="rounded-2xl bg-white/5 p-5 border border-white/10">
                <p className="text-3xl font-bold text-white">3+</p>
                <p className="text-xs text-neutral-300 mt-1">Payment Gateways</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
