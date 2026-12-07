"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Radio, Zap, Bike, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatRelativeTime } from "@/lib/utils";

interface UnassignedOrder {
  id: string;
  orderNumber: string;
  status: string;
  priority: number;
  createdAt: string;
  restaurant: { name: string; city: string };
}

interface DispatchLogItem {
  id: string;
  status: string;
  score?: number | null;
  distanceKm?: number | null;
  attempt: number;
  isManualOverride: boolean;
  offeredAt: string;
  order: { orderNumber: string };
  rider: { user: { firstName: string; lastName: string } };
}

interface OnlineRider {
  id: string;
  vehicleType: string;
  currentWorkload: number;
  maxWorkload: number;
  rating: number;
  user: { firstName: string; lastName: string };
}

export default function AdminDispatchPage() {
  const [unassigned, setUnassigned] = useState<UnassignedOrder[]>([]);
  const [logs, setLogs] = useState<DispatchLogItem[]>([]);
  const [riders, setRiders] = useState<OnlineRider[]>([]);

  const loadDispatch = async () => {
    const res = await fetch("/api/dispatch");
    const json = await res.json();
    if (json.success) {
      setUnassigned(json.data.unassignedOrders);
      setLogs(json.data.dispatchLogs);
      setRiders(json.data.onlineRiders);
    }
  };

  useEffect(() => {
    loadDispatch();
    const interval = setInterval(loadDispatch, 8000);
    return () => clearInterval(interval);
  }, []);

  const triggerAutoDispatch = async (orderId: string) => {
    const res = await fetch("/api/dispatch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId }),
    });
    const json = await res.json();
    if (res.ok && json.data?.assigned) {
      toast.success(
        `Assigned offer sent (score: ${json.data.candidate.score})`
      );
      loadDispatch();
    } else {
      toast.error(json.data?.reason || "No eligible riders found");
    }
  };

  const manualOverride = async (orderId: string, riderId: string) => {
    if (!riderId) return;
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "REASSIGN_RIDER", orderId, riderId }),
    });
    if (res.ok) {
      toast.success("Manual rider override applied");
      loadDispatch();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Radio className="h-6 w-6 text-primary animate-pulse" />
            Real-Time Smart Dispatch Engine
          </h2>
          <p className="text-sm text-muted-foreground">
            Auto-scores riders by distance, workload, rating, and priority
          </p>
        </div>
        <Badge variant="success">{riders.length} Riders Online</Badge>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Unassigned Orders */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Awaiting Rider Assignment ({unassigned.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {unassigned.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">
                All active orders have assigned riders.
              </p>
            ) : (
              unassigned.map((o) => (
                <div
                  key={o.id}
                  className="rounded-xl border p-4 space-y-3 bg-card"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-sm">{o.orderNumber}</span>
                      <p className="text-xs text-muted-foreground">
                        {o.restaurant.name} ({o.restaurant.city})
                      </p>
                    </div>
                    <Badge>{o.status}</Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      onClick={() => triggerAutoDispatch(o.id)}
                    >
                      <Zap className="h-3.5 w-3.5 mr-1" /> Auto-Dispatch Best
                      Rider
                    </Button>
                    <select
                      onChange={(e) => manualOverride(o.id, e.target.value)}
                      defaultValue=""
                      className="h-9 rounded-lg border bg-background px-2.5 text-xs"
                    >
                      <option value="">Manual Override...</option>
                      {riders.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.user.firstName} {r.user.lastName} (Load{" "}
                          {r.currentWorkload}/{r.maxWorkload})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Online Fleet */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Bike className="h-4 w-4 text-primary" />
              Available Dispatch Fleet
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {riders.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between rounded-xl border p-3 text-sm"
              >
                <div>
                  <p className="font-semibold">
                    {r.user.firstName} {r.user.lastName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {r.vehicleType} &bull; ★ {r.rating.toFixed(1)}
                  </p>
                </div>
                <Badge variant="outline">
                  Workload: {r.currentWorkload}/{r.maxWorkload}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Dispatch Audit Logs */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" />
            Dispatch Action Logs
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {logs.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              No dispatch events recorded yet.
            </p>
          ) : (
            logs.map((l) => (
              <div
                key={l.id}
                className="flex flex-wrap items-center justify-between gap-2 text-xs border-b pb-2 last:border-0"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold">
                    {l.order.orderNumber}
                  </span>
                  <span>
                    &rarr; {l.rider.user.firstName} {l.rider.user.lastName}
                  </span>
                  <Badge
                    variant={
                      l.status === "ACCEPTED" || l.status === "DELIVERED"
                        ? "success"
                        : l.status === "REJECTED" || l.status === "TIMED_OUT"
                        ? "destructive"
                        : "warning"
                    }
                  >
                    {l.status}
                  </Badge>
                  {l.isManualOverride && (
                    <Badge variant="secondary">Manual Override</Badge>
                  )}
                </div>
                <div className="text-muted-foreground">
                  {l.score ? `Score: ${l.score} • ` : ""}
                  {l.distanceKm ? `${l.distanceKm} km • ` : ""}
                  Attempt #{l.attempt} &bull; {formatRelativeTime(l.offeredAt)}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
