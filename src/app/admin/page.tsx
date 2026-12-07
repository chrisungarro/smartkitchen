"use client";

import { useState, useEffect } from "react";
import {
  Users,
  Store,
  Bike,
  DollarSign,
  ShoppingBag,
  TrendingUp,
  Star,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";

interface OverviewResponse {
  kpis: {
    totalUsers: number;
    activeUsers: number;
    totalRestaurants: number;
    pendingRestaurants: number;
    totalRiders: number;
    onlineRiders: number;
    pendingRiders: number;
    totalOrders: number;
    activeOrders: number;
    totalRevenue: number;
    totalCommission: number;
  };
  charts: {
    day: string;
    revenue: number;
    orders: number;
    avgDeliveryMins: number;
  }[];
  topRestaurants: {
    id: string;
    name: string;
    rating: number;
    _count: { orders: number };
  }[];
  topRiders: {
    id: string;
    rating: number;
    totalDeliveries: number;
    user: { firstName: string; lastName: string };
  }[];
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<OverviewResponse | null>(null);

  useEffect(() => {
    fetch("/api/admin/overview")
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setData(json.data);
      });
  }, []);

  if (!data) {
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

  const { kpis, charts, topRestaurants, topRiders } = data;

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Gross Revenue</p>
              <p className="text-2xl font-bold mt-1">
                {formatCurrency(kpis.totalRevenue)}
              </p>
              <p className="text-[11px] text-success mt-0.5">
                Commission: {formatCurrency(kpis.totalCommission)}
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
              <p className="text-xs text-muted-foreground">Total Orders</p>
              <p className="text-2xl font-bold mt-1">{kpis.totalOrders}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {kpis.activeOrders} active right now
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
              <p className="text-xs text-muted-foreground">Restaurants</p>
              <p className="text-2xl font-bold mt-1">{kpis.totalRestaurants}</p>
              <p className="text-[11px] text-amber-600 mt-0.5">
                {kpis.pendingRestaurants} pending KYC
              </p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
              <Store className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">
                Users &amp; Riders
              </p>
              <p className="text-2xl font-bold mt-1">{kpis.activeUsers}</p>
              <p className="text-[11px] text-success mt-0.5">
                {kpis.onlineRiders}/{kpis.totalRiders} riders online
              </p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-success/10 text-success flex items-center justify-center">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              Revenue Trend (7 Days)
            </CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="day" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#FF6B00"
                  fill="#FF6B00"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-primary" />
              Daily Orders Volume
            </CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="day" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Bar dataKey="orders" fill="#22C55E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Performance Leaderboards */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Store className="h-4 w-4 text-primary" />
              Top Performing Restaurants
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {topRestaurants.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between border-b pb-2.5 last:border-0"
              >
                <div>
                  <p className="font-semibold text-sm">{r.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {r._count.orders} orders completed
                  </p>
                </div>
                <Badge variant="secondary" className="gap-1">
                  <Star className="h-3 w-3 text-amber-500 fill-current" />
                  {r.rating.toFixed(1)}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Bike className="h-4 w-4 text-primary" />
              Top Performing Riders
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {topRiders.map((rider) => (
              <div
                key={rider.id}
                className="flex items-center justify-between border-b pb-2.5 last:border-0"
              >
                <div>
                  <p className="font-semibold text-sm">
                    {rider.user.firstName} {rider.user.lastName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {rider.totalDeliveries} deliveries
                  </p>
                </div>
                <Badge variant="secondary" className="gap-1">
                  <Star className="h-3 w-3 text-amber-500 fill-current" />
                  {rider.rating.toFixed(1)}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
