"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ClipboardList, ArrowRight, Clock } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ORDER_STATUS_LABELS } from "@/lib/constants";

interface OrderSummary {
  id: string;
  orderNumber: string;
  status: string;
  total: number;
  createdAt: string;
  restaurant: {
    name: string;
    logo?: string | null;
  };
  items: { id: string; name: string; quantity: number }[];
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/orders")
      .then((r) => r.json())
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setOrders(res.data);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const statusVariant = (status: string) => {
    if (status === "DELIVERED") return "success";
    if (status === "CANCELLED" || status === "REFUNDED") return "destructive";
    if (status === "PENDING") return "warning";
    return "default";
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 container mx-auto px-4 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">My Orders</h1>
            <p className="text-sm text-muted-foreground">
              Track active deliveries and review past orders
            </p>
          </div>
          <Link href="/restaurants">
            <Button>Order Again</Button>
          </Link>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <Skeleton key={n} className="h-28 rounded-xl" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <Card className="p-12 text-center space-y-4">
            <ClipboardList className="h-12 w-12 mx-auto text-muted-foreground" />
            <p className="text-lg font-semibold">No orders yet</p>
            <p className="text-sm text-muted-foreground">
              When you place an order, you can track it in real time here.
            </p>
            <Link href="/restaurants">
              <Button>Explore Restaurants</Button>
            </Link>
          </Card>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <Link key={order.id} href={`/orders/${order.id}`} className="block">
                <Card className="p-5 hover:border-primary/50 transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      {order.restaurant.logo && (
                        <img
                          src={order.restaurant.logo}
                          alt={order.restaurant.name}
                          className="h-14 w-14 rounded-xl object-cover border shrink-0"
                        />
                      )}
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-base">
                            {order.restaurant.name}
                          </h3>
                          <Badge variant={statusVariant(order.status)}>
                            {ORDER_STATUS_LABELS[order.status] || order.status}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {order.orderNumber} &bull;{" "}
                          {order.items
                            .map((i) => `${i.quantity}x ${i.name}`)
                            .join(", ")}
                        </p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDate(order.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4">
                      <span className="font-bold text-lg text-primary">
                        {formatCurrency(Number(order.total))}
                      </span>
                      <Button variant="outline" size="sm">
                        Track <ArrowRight className="ml-1.5 h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
