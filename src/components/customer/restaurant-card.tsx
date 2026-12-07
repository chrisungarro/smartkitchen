import Link from "next/link";
import { Star, Clock, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";

export interface RestaurantCardProps {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  logo?: string | null;
  coverImage?: string | null;
  city: string;
  cuisine: string[];
  averageDeliveryTime: number;
  minimumOrder: number;
  rating: number;
  totalRatings: number;
  isOpen: boolean;
  distanceKm?: number;
}

export function RestaurantCard({
  name,
  slug,
  coverImage,
  logo,
  city,
  cuisine,
  averageDeliveryTime,
  minimumOrder,
  rating,
  totalRatings,
  isOpen,
  distanceKm,
}: RestaurantCardProps) {
  return (
    <Link href={`/restaurants/${slug}`} className="group block">
      <Card className="overflow-hidden border-border/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
        <div className="relative h-44 w-full bg-muted overflow-hidden">
          <img
            src={
              coverImage ||
              "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800"
            }
            alt={name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

          {!isOpen && (
            <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
              <Badge variant="destructive" className="text-xs px-3 py-1">
                Currently Closed
              </Badge>
            </div>
          )}

          <div className="absolute top-3 right-3 flex items-center gap-1 rounded-full bg-background/95 backdrop-blur px-2.5 py-1 text-xs font-semibold shadow-sm">
            <Clock className="h-3.5 w-3.5 text-primary" />
            <span>{averageDeliveryTime} min</span>
          </div>

          {logo && (
            <div className="absolute bottom-3 left-3 h-12 w-12 rounded-xl border-2 border-white bg-white overflow-hidden shadow-md">
              <img
                src={logo}
                alt={`${name} logo`}
                className="h-full w-full object-cover"
              />
            </div>
          )}
        </div>

        <div className="p-4 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-bold text-base truncate group-hover:text-primary transition-colors">
              {name}
            </h3>
            <div className="flex items-center gap-1 shrink-0 rounded-md bg-amber-500/10 px-1.5 py-0.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
              <Star className="h-3.5 w-3.5 fill-current" />
              <span>{rating.toFixed(1)}</span>
              <span className="text-muted-foreground font-normal">
                ({totalRatings})
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-1">
            {cuisine.slice(0, 3).map((c) => (
              <Badge
                key={c}
                variant="secondary"
                className="text-[11px] font-medium bg-muted text-muted-foreground hover:bg-muted"
              >
                {c}
              </Badge>
            ))}
          </div>

          <div className="flex items-center justify-between pt-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {distanceKm !== undefined
                ? `${distanceKm.toFixed(1)} km away`
                : city}
            </span>
            {minimumOrder > 0 && (
              <span>Min. {formatCurrency(minimumOrder)}</span>
            )}
          </div>
        </div>
      </Card>
    </Link>
  );
}
