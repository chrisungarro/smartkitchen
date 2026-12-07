"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import {
  Power,
  Navigation,
  MapPin,
  Phone,
  Check,
  X,
  Timer,
  Camera,
  LocateFixed,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { formatCurrency } from "@/lib/utils";

interface DispatchOffer {
  id: string;
  orderId: string;
  distanceKm?: number | null;
  expiresAt?: string | null;
  order: {
    orderNumber: string;
    deliveryFee: number;
    deliveryAddressSnap?: { address: string; city: string } | null;
    restaurant: {
      name: string;
      address: string;
      latitude: number;
      longitude: number;
    };
  };
}

interface ActiveDelivery {
  id: string;
  orderNumber: string;
  status: string;
  deliveryFee: number;
  deliveryAddressSnap?: {
    address: string;
    city: string;
    latitude?: number;
    longitude?: number;
  } | null;
  restaurant: {
    name: string;
    address: string;
    phone: string;
    latitude: number;
    longitude: number;
  };
  customer: {
    user: { firstName: string; lastName: string; phone?: string | null };
  };
  items: { id: string; name: string; quantity: number }[];
}

export default function RiderDashboardPage() {
  const [rider, setRider] = useState<{
    isOnline: boolean;
    isAvailable: boolean;
    rating: number;
    totalDeliveries: number;
    walletBalance: number;
    verificationStatus: string;
  } | null>(null);
  const [offers, setOffers] = useState<DispatchOffer[]>([]);
  const [activeDeliveries, setActiveDeliveries] = useState<ActiveDelivery[]>([]);
  const [nowMs, setNowMs] = useState(Date.now());

  // Proof of delivery modal
  const [proofOrder, setProofOrder] = useState<ActiveDelivery | null>(null);
  const [proofImage, setProofImage] = useState("");
  const [deliveryPin, setDeliveryPin] = useState("");

  const loadData = async () => {
    const res = await fetch("/api/rider/me");
    const json = await res.json();
    if (json.success) {
      setRider(json.data.rider);
      setOffers(json.data.offers || []);
      setActiveDeliveries(json.data.activeDeliveries || []);
    }
  };

  useEffect(() => {
    loadData();
    const poll = setInterval(loadData, 8000);
    const tick = setInterval(() => setNowMs(Date.now()), 1000);
    return () => {
      clearInterval(poll);
      clearInterval(tick);
    };
  }, []);

  const toggleOnline = async () => {
    if (!rider) return;
    const next = !rider.isOnline;
    const res = await fetch("/api/rider/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isOnline: next, isAvailable: next }),
    });
    if (res.ok) {
      toast.success(next ? "You are now ONLINE" : "You are now OFFLINE");
      loadData();
    }
  };

  const syncLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation not supported");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        await fetch("/api/rider/me", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            currentLatitude: pos.coords.latitude,
            currentLongitude: pos.coords.longitude,
          }),
        });
        toast.success("GPS location updated");
      },
      () => {
        toast.error("Could not access GPS location");
      }
    );
  };

  const respondOffer = async (
    dispatchLogId: string,
    action: "ACCEPT_OFFER" | "REJECT_OFFER"
  ) => {
    const res = await fetch("/api/rider/assignments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, dispatchLogId }),
    });
    const json = await res.json();
    if (res.ok) {
      toast.success(json.message);
      loadData();
    } else {
      toast.error(json.error || "Action failed");
    }
  };

  const updateDelivery = async (orderId: string, nextStatus: string) => {
    const res = await fetch("/api/rider/assignments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "UPDATE_DELIVERY",
        orderId,
        reason: nextStatus,
        deliveryProofImage: proofImage || undefined,
        pin: deliveryPin || undefined,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      toast.success(`Delivery updated to ${nextStatus.replace(/_/g, " ")}`);
      setProofOrder(null);
      setProofImage("");
      setDeliveryPin("");
      loadData();
    } else {
      toast.error(json.error || "Update failed");
    }
  };

  return (
    <div className="space-y-6">
      {/* Online Status Header */}
      <Card className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold">
              {rider?.isOnline ? "You're Online" : "You're Offline"}
            </h2>
            <Badge variant={rider?.isOnline ? "success" : "secondary"}>
              {rider?.isOnline ? "Receiving Jobs" : "Paused"}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Deliveries: {rider?.totalDeliveries || 0} &bull; Rating: ★{" "}
            {rider?.rating.toFixed(1) || "5.0"} &bull; Wallet:{" "}
            {formatCurrency(Number(rider?.walletBalance || 0))}
          </p>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={syncLocation}>
            <LocateFixed className="h-4 w-4 mr-1.5" /> Sync GPS
          </Button>
          <Button
            variant={rider?.isOnline ? "destructive" : "success"}
            onClick={toggleOnline}
          >
            <Power className="h-4 w-4 mr-1.5" />
            {rider?.isOnline ? "Go Offline" : "Go Online"}
          </Button>
        </div>
      </Card>

      {/* Incoming Job Offers with Countdown */}
      {offers.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-bold text-lg text-primary flex items-center gap-2">
            <Timer className="h-5 w-5 animate-pulse" />
            Incoming Delivery Offers ({offers.length})
          </h3>
          {offers.map((offer) => {
            const secsLeft = offer.expiresAt
              ? Math.max(
                  0,
                  Math.floor(
                    (new Date(offer.expiresAt).getTime() - nowMs) / 1000
                  )
                )
              : 60;

            return (
              <Card
                key={offer.id}
                className="border-primary bg-primary/5 p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-bold text-base">
                      {offer.order.orderNumber}
                    </span>
                    <p className="text-sm font-medium mt-0.5">
                      Pickup: {offer.order.restaurant.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {offer.order.restaurant.address}
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge variant="warning" className="text-sm px-3 py-1">
                      {secsLeft}s left
                    </Badge>
                    <p className="text-xs font-bold text-success mt-1">
                      Earn{" "}
                      {formatCurrency(
                        Math.round(Number(offer.order.deliveryFee) * 0.8)
                      )}
                    </p>
                  </div>
                </div>

                {offer.order.deliveryAddressSnap && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-primary" />
                    Drop-off: {offer.order.deliveryAddressSnap.address},{" "}
                    {offer.order.deliveryAddressSnap.city}
                  </p>
                )}

                <div className="flex gap-3">
                  <Button
                    variant="destructive"
                    className="flex-1"
                    onClick={() => respondOffer(offer.id, "REJECT_OFFER")}
                  >
                    <X className="h-4 w-4 mr-1.5" /> Decline
                  </Button>
                  <Button
                    variant="success"
                    className="flex-1"
                    onClick={() => respondOffer(offer.id, "ACCEPT_OFFER")}
                  >
                    <Check className="h-4 w-4 mr-1.5" /> Accept Job
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Active Deliveries */}
      <div className="space-y-4">
        <h3 className="font-bold text-lg">
          Active Deliveries ({activeDeliveries.length})
        </h3>

        {activeDeliveries.length === 0 ? (
          <Card className="p-10 text-center text-muted-foreground">
            No active deliveries. Stay online to receive nearby dispatch jobs.
          </Card>
        ) : (
          activeDeliveries.map((order) => {
            const pickupMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${order.restaurant.latitude},${order.restaurant.longitude}`;
            const dropoffMapsUrl = order.deliveryAddressSnap?.latitude
              ? `https://www.google.com/maps/dir/?api=1&destination=${order.deliveryAddressSnap.latitude},${order.deliveryAddressSnap.longitude}`
              : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  order.deliveryAddressSnap?.address || ""
                )}`;

            return (
              <Card key={order.id}>
                <CardHeader className="flex flex-row items-center justify-between border-b">
                  <div>
                    <CardTitle className="text-base">
                      {order.orderNumber} &bull; {order.restaurant.name}
                    </CardTitle>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Customer: {order.customer.user.firstName}{" "}
                      {order.customer.user.lastName}
                    </p>
                  </div>
                  <Badge>{order.status.replace(/_/g, " ")}</Badge>
                </CardHeader>
                <CardContent className="p-5 space-y-4">
                  <div className="grid sm:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl border p-3 space-y-1.5">
                      <p className="font-semibold text-primary">
                        1. Pickup Location
                      </p>
                      <p>{order.restaurant.address}</p>
                      <a
                        href={pickupMapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center text-primary font-medium hover:underline"
                      >
                        <Navigation className="h-3.5 w-3.5 mr-1" /> Navigate to
                        Kitchen
                      </a>
                    </div>

                    <div className="rounded-xl border p-3 space-y-1.5">
                      <p className="font-semibold text-success">
                        2. Customer Drop-off
                      </p>
                      <p>
                        {order.deliveryAddressSnap?.address},{" "}
                        {order.deliveryAddressSnap?.city}
                      </p>
                      <div className="flex items-center gap-3">
                        <a
                          href={dropoffMapsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center text-primary font-medium hover:underline"
                        >
                          <Navigation className="h-3.5 w-3.5 mr-1" /> Navigate
                        </a>
                        {order.customer.user.phone && (
                          <a
                            href={`tel:${order.customer.user.phone}`}
                            className="inline-flex items-center text-foreground font-medium hover:underline"
                          >
                            <Phone className="h-3.5 w-3.5 mr-1" /> Call
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(order.status === "CONFIRMED" ||
                      order.status === "PREPARING" ||
                      order.status === "READY_FOR_PICKUP") && (
                      <Button
                        onClick={() => updateDelivery(order.id, "PICKED_UP")}
                      >
                        Confirm Food Picked Up
                      </Button>
                    )}

                    {order.status === "PICKED_UP" && (
                      <Button
                        onClick={() => updateDelivery(order.id, "IN_TRANSIT")}
                      >
                        Start Delivery (In Transit)
                      </Button>
                    )}

                    {order.status === "IN_TRANSIT" && (
                      <Button
                        variant="success"
                        onClick={() => setProofOrder(order)}
                      >
                        <Camera className="h-4 w-4 mr-1.5" /> Upload Proof &amp;
                        Complete
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Proof of Delivery Modal */}
      <Dialog
        open={!!proofOrder}
        onOpenChange={(open) => !open && setProofOrder(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Complete Delivery ({proofOrder?.orderNumber})
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Customer Delivery PIN (4 digits)</Label>
              <Input
                placeholder="Ask customer for their 4-digit PIN"
                value={deliveryPin}
                onChange={(e) => setDeliveryPin(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Delivery Proof Photo URL</Label>
              <Input
                placeholder="https://..."
                value={proofImage}
                onChange={(e) => setProofImage(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="success"
              onClick={() =>
                proofOrder && updateDelivery(proofOrder.id, "DELIVERED")
              }
            >
              Confirm Delivered
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
