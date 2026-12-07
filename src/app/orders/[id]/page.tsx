"use client";

import { useState, useEffect, use } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  CheckCircle2,
  Clock,
  ChefHat,
  Bike,
  PackageCheck,
  MapPin,
  Phone,
  Star,
  AlertTriangle,
  ArrowLeft,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ORDER_STATUS_LABELS } from "@/lib/constants";
import { LiveTrackingMap } from "@/components/maps/live-tracking-map";

const STEPS = [
  { key: "PENDING", label: "Order Placed", icon: Clock },
  { key: "CONFIRMED", label: "Confirmed", icon: CheckCircle2 },
  { key: "PREPARING", label: "Preparing", icon: ChefHat },
  { key: "READY_FOR_PICKUP", label: "Ready", icon: PackageCheck },
  { key: "IN_TRANSIT", label: "On the Way", icon: Bike },
  { key: "DELIVERED", label: "Delivered", icon: CheckCircle2 },
];

interface OrderDetail {
  id: string;
  orderNumber: string;
  status: string;
  subtotal: number;
  deliveryFee: number;
  serviceFee: number;
  discount: number;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  deliveryPin?: string | null;
  deliveryAddressSnap?: { address: string; city: string; state: string } | null;
  createdAt: string;
  restaurant: {
    id: string;
    name: string;
    address: string;
    phone: string;
    logo?: string | null;
  };
  rider?: {
    id: string;
    vehicleType: string;
    vehiclePlate?: string | null;
    rating: number;
    currentLatitude?: number | null;
    currentLongitude?: number | null;
    user: { firstName: string; lastName: string; phone?: string | null };
  } | null;
  items: { id: string; name: string; quantity: number; price: number }[];
  reviews: { id: string; targetType: string; rating: number }[];
  refunds: { id: string; status: string; reason: string }[];
}

export default function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);

  const [showRefundModal, setShowRefundModal] = useState(false);
  const [refundReason, setRefundReason] = useState("");
  const [ratingTarget, setRatingTarget] = useState<"RESTAURANT" | "RIDER" | null>(
    null
  );
  const [ratingValue, setRatingValue] = useState(5);
  const [ratingComment, setRatingComment] = useState("");

  const loadOrder = async () => {
    try {
      const res = await fetch(`/api/orders/${id}`);
      const json = await res.json();
      if (json.success) setOrder(json.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrder();
    const interval = setInterval(loadOrder, 10000); // Live poll every 10s
    return () => clearInterval(interval);
  }, [id]);

  const handleCancel = async () => {
    const res = await fetch(`/api/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "CANCEL", reason: "Customer cancelled" }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Cannot cancel order");
      return;
    }
    toast.success("Order cancelled");
    loadOrder();
  };

  const handleRequestRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`/api/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "REQUEST_REFUND", reason: refundReason }),
    });
    if (res.ok) {
      toast.success("Refund request submitted");
      setShowRefundModal(false);
      loadOrder();
    } else {
      toast.error("Failed to submit refund request");
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ratingTarget) return;
    const res = await fetch(`/api/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "REVIEW",
        targetType: ratingTarget,
        rating: ratingValue,
        comment: ratingComment,
      }),
    });
    if (res.ok) {
      toast.success("Thank you for your feedback!");
      setRatingTarget(null);
      setRatingComment("");
      loadOrder();
    } else {
      toast.error("Could not submit rating");
    }
  };

  const getStepIndex = (status: string) => {
    if (status === "PICKED_UP") return 4;
    return STEPS.findIndex((s) => s.key === status);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 container mx-auto px-4 py-8 space-y-6">
        <Link
          href="/orders"
          className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to My Orders
        </Link>

        {loading || !order ? (
          <Skeleton className="h-96 rounded-xl" />
        ) : (
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {/* Status Tracker */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-xl">
                      Order {order.orderNumber}
                    </CardTitle>
                    <p className="text-xs text-muted-foreground mt-1">
                      Placed on {formatDate(order.createdAt)}
                    </p>
                  </div>
                  <Badge
                    variant={
                      order.status === "DELIVERED"
                        ? "success"
                        : order.status === "CANCELLED"
                        ? "destructive"
                        : "default"
                    }
                  >
                    {ORDER_STATUS_LABELS[order.status] || order.status}
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-6">
                  {order.status !== "CANCELLED" && order.status !== "REFUNDED" && (
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-2">
                      {STEPS.map((step, idx) => {
                        const activeIdx = getStepIndex(order.status);
                        const done = idx <= activeIdx;
                        const Icon = step.icon;
                        return (
                          <div
                            key={step.key}
                            className="flex flex-col items-center text-center gap-1.5"
                          >
                            <div
                              className={`h-10 w-10 rounded-full flex items-center justify-center border-2 transition-colors ${
                                done
                                  ? "bg-primary text-white border-primary"
                                  : "bg-muted text-muted-foreground border-border"
                              }`}
                            >
                              <Icon className="h-5 w-5" />
                            </div>
                            <span
                              className={`text-[11px] font-medium ${
                                done ? "text-foreground" : "text-muted-foreground"
                              }`}
                            >
                              {step.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {order.deliveryPin && order.status !== "DELIVERED" && (
                    <div className="rounded-xl bg-primary/10 border border-primary/20 p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-primary">
                          Delivery Confirmation PIN
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Share this code with your rider upon arrival
                        </p>
                      </div>
                      <span className="text-2xl font-extrabold tracking-widest text-primary">
                        {order.deliveryPin}
                      </span>
                    </div>
                  )}

                  {/* Rider Card */}
                  {order.rider && (
                    <div className="rounded-xl border p-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-11 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                          <Bike className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-semibold text-sm">
                            {order.rider.user.firstName}{" "}
                            {order.rider.user.lastName}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {order.rider.vehicleType} &bull;{" "}
                            {order.rider.vehiclePlate || "Verified Rider"} &bull;{" "}
                            ★ {order.rider.rating.toFixed(1)}
                          </p>
                        </div>
                      </div>
                      {order.rider.user.phone && (
                        <a href={`tel:${order.rider.user.phone}`}>
                          <Button variant="outline" size="sm">
                            <Phone className="h-4 w-4 mr-1.5" /> Call
                          </Button>
                        </a>
                      )}
                    </div>
                  )}

                  {order.status !== "CANCELLED" && order.status !== "REFUNDED" && (
                    <LiveTrackingMap
                      restaurant={order.restaurant}
                      customerAddress={order.deliveryAddressSnap}
                      rider={order.rider}
                    />
                  )}
                </CardContent>
              </Card>

              {/* Items */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">
                    Items from {order.restaurant.name}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex justify-between text-sm py-1.5 border-b last:border-0"
                    >
                      <span>
                        <strong>{item.quantity}x</strong> {item.name}
                      </span>
                      <span className="font-medium">
                        {formatCurrency(Number(item.price) * item.quantity)}
                      </span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>

            {/* Summary & Actions */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Payment & Delivery</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                  {order.deliveryAddressSnap && (
                    <div className="flex items-start gap-2 text-muted-foreground">
                      <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <span>
                        {order.deliveryAddressSnap.address},{" "}
                        {order.deliveryAddressSnap.city}
                      </span>
                    </div>
                  )}
                  <div className="space-y-1.5 pt-2 border-t">
                    <div className="flex justify-between text-muted-foreground">
                      <span>Subtotal</span>
                      <span>{formatCurrency(Number(order.subtotal))}</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>Delivery Fee</span>
                      <span>{formatCurrency(Number(order.deliveryFee))}</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>Service Fee</span>
                      <span>{formatCurrency(Number(order.serviceFee))}</span>
                    </div>
                    {Number(order.discount) > 0 && (
                      <div className="flex justify-between text-success">
                        <span>Discount</span>
                        <span>-{formatCurrency(Number(order.discount))}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-base pt-2 border-t">
                      <span>Total ({order.paymentMethod})</span>
                      <span className="text-primary">
                        {formatCurrency(Number(order.total))}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="space-y-2 pt-2">
                    {(order.status === "PENDING" ||
                      order.status === "CONFIRMED") && (
                      <Button
                        variant="destructive"
                        className="w-full"
                        onClick={handleCancel}
                      >
                        Cancel Order
                      </Button>
                    )}

                    {order.status === "DELIVERED" && (
                      <>
                        {!order.reviews.some(
                          (r) => r.targetType === "RESTAURANT"
                        ) && (
                          <Button
                            variant="outline"
                            className="w-full"
                            onClick={() => setRatingTarget("RESTAURANT")}
                          >
                            <Star className="h-4 w-4 mr-1.5 text-amber-500" />
                            Rate Restaurant
                          </Button>
                        )}
                        {order.rider &&
                          !order.reviews.some((r) => r.targetType === "RIDER") && (
                            <Button
                              variant="outline"
                              className="w-full"
                              onClick={() => setRatingTarget("RIDER")}
                            >
                              <Star className="h-4 w-4 mr-1.5 text-amber-500" />
                              Rate Rider
                            </Button>
                          )}
                        {order.refunds.length === 0 && (
                          <Button
                            variant="ghost"
                            className="w-full text-destructive"
                            onClick={() => setShowRefundModal(true)}
                          >
                            <AlertTriangle className="h-4 w-4 mr-1.5" />
                            Request Refund
                          </Button>
                        )}
                      </>
                    )}

                    {order.refunds.length > 0 && (
                      <div className="rounded-lg bg-muted p-3 text-xs">
                        Refund Status:{" "}
                        <strong className="uppercase">
                          {order.refunds[0].status}
                        </strong>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </main>

      {/* Refund Modal */}
      <Dialog open={showRefundModal} onOpenChange={setShowRefundModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request a Refund</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleRequestRefund} className="space-y-4">
            <Textarea
              placeholder="Tell us what went wrong (missing items, cold food, damaged packaging)..."
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              required
            />
            <DialogFooter>
              <Button type="submit" variant="destructive">
                Submit Refund Request
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Rating Modal */}
      <Dialog
        open={!!ratingTarget}
        onOpenChange={(open) => !open && setRatingTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Rate {ratingTarget === "RESTAURANT" ? "Restaurant" : "Dispatch Rider"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmitReview} className="space-y-4">
            <div className="flex justify-center gap-2 py-2">
              {[1, 2, 3, 4, 5].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setRatingValue(num)}
                  className="p-1"
                >
                  <Star
                    className={`h-8 w-8 ${
                      num <= ratingValue
                        ? "text-amber-400 fill-amber-400"
                        : "text-muted-foreground"
                    }`}
                  />
                </button>
              ))}
            </div>
            <Textarea
              placeholder="Write a brief review (optional)"
              value={ratingComment}
              onChange={(e) => setRatingComment(e.target.value)}
            />
            <DialogFooter>
              <Button type="submit">Submit Rating</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}
