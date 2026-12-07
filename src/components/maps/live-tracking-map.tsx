"use client";

import { MapPin, Navigation, Bike, Store } from "lucide-react";
import { calculateDistance, estimateDeliveryTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface LiveTrackingMapProps {
  restaurant: {
    name: string;
    address: string;
    latitude?: number;
    longitude?: number;
  };
  customerAddress?: {
    address: string;
    latitude?: number;
    longitude?: number;
  } | null;
  rider?: {
    currentLatitude?: number | null;
    currentLongitude?: number | null;
    user: { firstName: string; lastName: string };
  } | null;
}

export function LiveTrackingMap({
  restaurant,
  customerAddress,
  rider,
}: LiveTrackingMapProps) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  const rLat = restaurant.latitude ?? 6.4281;
  const rLng = restaurant.longitude ?? 3.4219;
  const cLat = customerAddress?.latitude ?? 6.4474;
  const cLng = customerAddress?.longitude ?? 3.4706;

  const riderLat = rider?.currentLatitude ?? rLat;
  const riderLng = rider?.currentLongitude ?? rLng;

  const remainingKm = calculateDistance(riderLat, riderLng, cLat, cLng);
  const etaMins = estimateDeliveryTime(remainingKm);

  const embedUrl = apiKey
    ? `https://www.google.com/maps/embed/v1/directions?key=${apiKey}&origin=${riderLat},${riderLng}&destination=${cLat},${cLng}&mode=driving`
    : null;

  return (
    <div className="rounded-2xl border overflow-hidden bg-card">
      <div className="p-4 border-b flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Navigation className="h-4 w-4 text-primary" />
          <span className="font-semibold text-sm">Live Route &amp; ETA</span>
        </div>
        <Badge variant="secondary">
          Est. {etaMins} mins ({remainingKm.toFixed(1)} km)
        </Badge>
      </div>

      {embedUrl ? (
        <iframe
          title="Live Delivery Tracking Map"
          src={embedUrl}
          className="w-full h-64 border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      ) : (
        <div className="p-6 bg-gradient-to-br from-muted/50 to-muted space-y-4">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-primary/15 text-primary flex items-center justify-center">
                <Store className="h-4 w-4" />
              </div>
              <div>
                <p className="font-semibold">{restaurant.name}</p>
                <p className="text-muted-foreground">{restaurant.address}</p>
              </div>
            </div>
            {rider && (
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-amber-500/15 text-amber-600 flex items-center justify-center">
                  <Bike className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-semibold">
                    {rider.user.firstName} {rider.user.lastName}
                  </p>
                  <p className="text-muted-foreground">
                    {riderLat.toFixed(4)}, {riderLng.toFixed(4)}
                  </p>
                </div>
              </div>
            )}
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-success/15 text-success flex items-center justify-center">
                <MapPin className="h-4 w-4" />
              </div>
              <div>
                <p className="font-semibold">Drop-off</p>
                <p className="text-muted-foreground">
                  {customerAddress?.address || "Customer Location"}
                </p>
              </div>
            </div>
          </div>

          <div className="h-2 rounded-full bg-background overflow-hidden">
            <div className="h-full w-2/3 bg-primary rounded-full animate-pulse" />
          </div>
        </div>
      )}
    </div>
  );
}
