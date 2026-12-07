"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Check, X, ChefHat, PackageCheck } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ORDER_STATUS_LABELS } from "@/lib/constants";

interface OrderRow {
  id: string;
  orderNumber: string;
  status: string;
  total: number;
  specialInstructions?: string | null;
  createdAt: string;
  customer: { user: { firstName: string; lastName: string; phone?: string } };
  rider?: { user: { firstName: string; lastName: string } } | null;
  items: { id: string; name: string; quantity: number; price: number }[];
}

export default function RestaurantOrdersPage() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [filter, setFilter] = useState("ALL");

  const loadOrders = async () => {
    const res = await fetch("/api/restaurant/orders");
    const json = await res.json();
    if (json.success) setOrders(json.data);
  };

  useEffect(() => {
    loadOrders();
    const interval = setInterval(loadOrders, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleAction = async (orderId: string, status: string) => {
    const res = await fetch("/api/restaurant/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, status }),
    });
    if (res.ok) {
      toast.success(`Order moved to ${status}`);
      loadOrders();
    } else {
      toast.error("Failed to update order");
    }
  };

  const filtered =
    filter === "ALL" ? orders : orders.filter((o) => o.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {[
          "ALL",
          "PENDING",
          "CONFIRMED",
          "PREPARING",
          "READY_FOR_PICKUP",
          "DELIVERED",
          "CANCELLED",
        ].map((status) => (
          <Button
            key={status}
            variant={filter === status ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter(status)}
          >
            {status === "ALL" ? "All Orders" : ORDER_STATUS_LABELS[status] || status}
          </Button>
        ))}
      </div>

      <div className="space-y-4">
        {filtered.map((o) => (
          <Card key={o.id} className="p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-base">{o.orderNumber}</span>
                  <Badge>{ORDER_STATUS_LABELS[o.status] || o.status}</Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Customer: {o.customer.user.firstName} {o.customer.user.lastName}{" "}
                  &bull; {formatDate(o.createdAt)}
                </p>
              </div>
              <span className="font-bold text-lg text-primary">
                {formatCurrency(Number(o.total))}
              </span>
            </div>

            <div className="rounded-lg bg-muted/50 p-3 text-sm space-y-1">
              {o.items.map((item) => (
                <div key={item.id} className="flex justify-between">
                  <span>
                    {item.quantity}x {item.name}
                  </span>
                  <span>{formatCurrency(Number(item.price) * item.quantity)}</span>
                </div>
              ))}
              {o.specialInstructions && (
                <p className="text-xs italic text-muted-foreground pt-1 border-t">
                  Note: {o.specialInstructions}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-muted-foreground">
                {o.rider
                  ? `Rider: ${o.rider.user.firstName} ${o.rider.user.lastName}`
                  : "No rider assigned yet"}
              </div>
              <div className="flex gap-2">
                {o.status === "PENDING" && (
                  <>
                    <Button
                      size="sm"
                      variant="success"
                      onClick={() => handleAction(o.id, "CONFIRMED")}
                    >
                      <Check className="h-4 w-4 mr-1" /> Accept Order
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleAction(o.id, "CANCELLED")}
                    >
                      <X className="h-4 w-4 mr-1" /> Reject
                    </Button>
                  </>
                )}
                {o.status === "CONFIRMED" && (
                  <Button
                    size="sm"
                    onClick={() => handleAction(o.id, "PREPARING")}
                  >
                    <ChefHat className="h-4 w-4 mr-1" /> Start Preparing
                  </Button>
                )}
                {o.status === "PREPARING" && (
                  <Button
                    size="sm"
                    variant="success"
                    onClick={() => handleAction(o.id, "READY_FOR_PICKUP")}
                  >
                    <PackageCheck className="h-4 w-4 mr-1" /> Ready for Pickup
                  </Button>
                )}
              </div>
            </div>
          </Card>
        ))}

        {filtered.length === 0 && (
          <Card className="p-12 text-center text-muted-foreground">
            No orders match this filter.
          </Card>
        )}
      </div>
    </div>
  );
}
