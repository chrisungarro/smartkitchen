"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import {
  DollarSign,
  ShoppingBag,
  Clock,
  Star,
  Check,
  X,
  ChefHat,
  PackageCheck,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatRelativeTime } from "@/lib/utils";

interface DashboardData {
  restaurant: {
    id: string;
    name: string;
    isOpen: boolean;
    isVerified: boolean;
    verificationStatus: string;
    rating: number;
    totalRatings: number;
  };
  analytics: {
    totalOrders: number;
    pendingOrders: number;
    activeOrders: number;
    deliveredOrders: number;
    totalSales: number;
    netEarnings: number;
    chart: { day: string; revenue: number; orders: number }[];
  };
}

interface RestaurantOrder {
  id: string;
  orderNumber: string;
  status: string;
  total: number;
  createdAt: string;
  customer: { user: { firstName: string; lastName: string } };
  items: { id: string; name: string; quantity: number }[];
}

export default function RestaurantOverviewPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [orders, setOrders] = useState<RestaurantOrder[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    try {
      const [meRes, ordRes] = await Promise.all([
        fetch("/api/restaurant/me").then((r) => r.json()),
        fetch("/api/restaurant/orders").then((r) => r.json()),
      ]);
      if (meRes.success) setData(meRes.data);
      if (ordRes.success) setOrders(ordRes.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    const interval = setInterval(loadAll, 15000);
    return () => clearInterval(interval);
  }, []);

  const toggleOpen = async () => {
    if (!data) return;
    const next = !data.restaurant.isOpen;
    const res = await fetch("/api/restaurant/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isOpen: next }),
    });
    if (res.ok) {
      toast.success(next ? "Kitchen is now OPEN" : "Kitchen is now CLOSED");
      loadAll();
    }
  };

  const updateOrderStatus = async (orderId: string, status: string) => {
    const res = await fetch("/api/restaurant/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, status }),
    });
    if (res.ok) {
      toast.success(`Order updated to ${status.replace(/_/g, " ")}`);
      loadAll();
    } else {
      toast.error("Failed to update order");
    }
  };

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <Skeleton key={n} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-xl" />
      </div>
    );
  }

  const liveOrders = orders.filter((o) =>
    ["PENDING", "CONFIRMED", "PREPARING"].includes(o.status)
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border bg-card p-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold">{data.restaurant.name}</h2>
            <Badge
              variant={
                data.restaurant.verificationStatus === "APPROVED"
                  ? "success"
                  : "warning"
              }
            >
              {data.restaurant.verificationStatus}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            {data.analytics.pendingOrders} incoming orders waiting for confirmation
          </p>
        </div>

        <Button
          variant={data.restaurant.isOpen ? "success" : "destructive"}
          onClick={toggleOpen}
        >
          {data.restaurant.isOpen ? "Accepting Orders (Open)" : "Paused (Closed)"}
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-medium">
                Net Earnings
              </p>
              <p className="text-2xl font-bold mt-1">
                {formatCurrency(data.analytics.netEarnings)}
              </p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <DollarSign className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-medium">
                Total Orders
              </p>
              <p className="text-2xl font-bold mt-1">
                {data.analytics.totalOrders}
              </p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <ShoppingBag className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-medium">
                Active Queue
              </p>
              <p className="text-2xl font-bold mt-1">
                {data.analytics.activeOrders + data.analytics.pendingOrders}
              </p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
              <Clock className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-medium">
                Customer Rating
              </p>
              <p className="text-2xl font-bold mt-1">
                {data.restaurant.rating.toFixed(1)} ★
              </p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-success/10 text-success flex items-center justify-center">
              <Star className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Chart + Live Orders */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">7-Day Sales Performance</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.analytics.chart}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="day" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#FF6B00"
                  fill="#FF6B00"
                  fillOpacity={0.15}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Live Incoming Orders</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 max-h-72 overflow-y-auto">
            {liveOrders.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">
                No active orders right now.
              </p>
            ) : (
              liveOrders.map((o) => (
                <div
                  key={o.id}
                  className="rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm">{o.orderNumber}</span>
                      <Badge>{o.status}</Badge>
                      <span className="text-xs text-muted-foreground">
                        {formatRelativeTime(o.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {o.customer.user.firstName} {o.customer.user.lastName}{" "}
                      &bull;{" "}
                      {o.items.map((i) => `${i.quantity}x ${i.name}`).join(", ")}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {o.status === "PENDING" && (
                      <>
                        <Button
                          size="sm"
                          variant="success"
                          onClick={() => updateOrderStatus(o.id, "CONFIRMED")}
                        >
                          <Check className="h-3.5 w-3.5 mr-1" /> Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => updateOrderStatus(o.id, "CANCELLED")}
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    )}
                    {o.status === "CONFIRMED" && (
                      <Button
                        size="sm"
                        onClick={() => updateOrderStatus(o.id, "PREPARING")}
                      >
                        <ChefHat className="h-3.5 w-3.5 mr-1" /> Prepare
                      </Button>
                    )}
                    {o.status === "PREPARING" && (
                      <Button
                        size="sm"
                        variant="success"
                        onClick={() =>
                          updateOrderStatus(o.id, "READY_FOR_PICKUP")
                        }
                      >
                        <PackageCheck className="h-3.5 w-3.5 mr-1" /> Ready
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
