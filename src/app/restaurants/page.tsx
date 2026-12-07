"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, Star, Clock } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import {
  RestaurantCard,
  RestaurantCardProps,
} from "@/components/customer/restaurant-card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CUISINES } from "@/lib/constants";
import { cn } from "@/lib/utils";

function RestaurantsExplorer() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const initialCuisine = searchParams.get("cuisine") || "";
  const initialSort = searchParams.get("sortBy") || "rating";

  const [query, setQuery] = useState(initialQuery);
  const [cuisine, setCuisine] = useState(initialCuisine);
  const [minRating, setMinRating] = useState<string>("");
  const [maxDeliveryTime, setMaxDeliveryTime] = useState<string>("");
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [sortBy, setSortBy] = useState(initialSort);
  const [restaurants, setRestaurants] = useState<RestaurantCardProps[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRestaurants = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query) params.set("q", query);
      if (cuisine) params.set("cuisine", cuisine);
      if (minRating) params.set("minRating", minRating);
      if (maxDeliveryTime) params.set("maxDeliveryTime", maxDeliveryTime);
      if (maxPrice) params.set("maxPrice", maxPrice);
      if (sortBy) params.set("sortBy", sortBy);

      const res = await fetch(`/api/restaurants?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setRestaurants(json.data);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRestaurants();
  }, [cuisine, minRating, maxDeliveryTime, maxPrice, sortBy]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchRestaurants();
  };

  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Explore Restaurants
          </h1>
          <p className="text-sm text-muted-foreground">
            Search kitchens, dishes, and filter by cuisine, rating, price, or
            delivery time
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2 w-full md:w-96">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search restaurants or menu items..."
              className="pl-9"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <Button type="submit">Search</Button>
        </form>
      </div>

      {/* Cuisine Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setCuisine("")}
          className={cn(
            "shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold border transition-colors",
            cuisine === ""
              ? "bg-primary text-white border-primary"
              : "bg-card hover:bg-muted"
          )}
        >
          All Cuisines
        </button>
        {CUISINES.map((c) => (
          <button
            key={c}
            onClick={() => setCuisine(c === cuisine ? "" : c)}
            className={cn(
              "shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold border transition-colors",
              cuisine === c
                ? "bg-primary text-white border-primary"
                : "bg-card hover:bg-muted"
            )}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground mr-2">
          <SlidersHorizontal className="h-4 w-4" />
          Filters:
        </div>

        <select
          value={minRating}
          onChange={(e) => setMinRating(e.target.value)}
          className="h-9 rounded-lg border bg-background px-3 text-xs font-medium"
        >
          <option value="">Any Rating</option>
          <option value="4.5">4.5+ Stars</option>
          <option value="4.0">4.0+ Stars</option>
          <option value="3.5">3.5+ Stars</option>
        </select>

        <select
          value={maxDeliveryTime}
          onChange={(e) => setMaxDeliveryTime(e.target.value)}
          className="h-9 rounded-lg border bg-background px-3 text-xs font-medium"
        >
          <option value="">Any Delivery Time</option>
          <option value="25">Under 25 mins</option>
          <option value="35">Under 35 mins</option>
          <option value="45">Under 45 mins</option>
        </select>

        <select
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          className="h-9 rounded-lg border bg-background px-3 text-xs font-medium"
        >
          <option value="">Any Price</option>
          <option value="5000">Items under ₦5,000</option>
          <option value="10000">Items under ₦10,000</option>
        </select>

        <div className="ml-auto flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Sort by:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="h-9 rounded-lg border bg-background px-3 text-xs font-medium"
          >
            <option value="rating">Highest Rated</option>
            <option value="deliveryTime">Fastest Delivery</option>
            <option value="price">Lowest Min. Order</option>
          </select>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <Skeleton key={n} className="h-72 rounded-xl" />
          ))}
        </div>
      ) : restaurants.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-16 text-center space-y-3">
          <div className="flex justify-center gap-2 text-muted-foreground">
            <Star className="h-6 w-6" />
            <Clock className="h-6 w-6" />
          </div>
          <p className="font-semibold text-lg">No matching restaurants found</p>
          <p className="text-sm text-muted-foreground">
            Try adjusting your search query or clearing some filters.
          </p>
          <Button
            variant="outline"
            onClick={() => {
              setQuery("");
              setCuisine("");
              setMinRating("");
              setMaxDeliveryTime("");
              setMaxPrice("");
            }}
          >
            Reset Filters
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {restaurants.map((r) => (
            <RestaurantCard key={r.id} {...r} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function RestaurantsPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="container mx-auto px-4 py-8">
              <Skeleton className="h-96 rounded-xl" />
            </div>
          }
        >
          <RestaurantsExplorer />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
