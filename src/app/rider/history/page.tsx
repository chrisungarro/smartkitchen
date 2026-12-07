"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";

interface HistoryItem {
  id: string;
  orderNumber: string;
  status: string;
  deliveryFee: number;
  updatedAt: string;
  restaurant: { name: string; address: string };
}

export default function RiderHistoryPage() {
  const [history, setHistory] = useState<HistoryItem[]>([]);

  useEffect(() => {
    fetch("/api/rider/me")
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setHistory(json.data.history || []);
      });
  }, []);

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Delivery History</h2>
      {history.length === 0 ? (
        <Card className="p-12 text-center text-muted-foreground">
          No completed deliveries yet.
        </Card>
      ) : (
        history.map((item) => (
          <Card
            key={item.id}
            className="p-4 flex items-center justify-between gap-4"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm">{item.orderNumber}</span>
                <Badge
                  variant={
                    item.status === "DELIVERED" ? "success" : "destructive"
                  }
                >
                  {item.status}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {item.restaurant.name} &bull; {formatDate(item.updatedAt)}
              </p>
            </div>
            <span className="font-bold text-success">
              +{formatCurrency(Math.round(Number(item.deliveryFee) * 0.8))}
            </span>
          </Card>
        ))
      )}
    </div>
  );
}
