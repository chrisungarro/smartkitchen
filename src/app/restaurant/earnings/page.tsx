"use client";

import { useState, useEffect } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/utils";

interface SettlementRow {
  id: string;
  reference: string;
  amount: number;
  fee: number;
  netAmount: number;
  status: string;
  createdAt: string;
}

export default function RestaurantEarningsPage() {
  const [analytics, setAnalytics] = useState<{
    totalSales: number;
    totalCommission: number;
    netEarnings: number;
    chart: { day: string; revenue: number; orders: number }[];
  } | null>(null);
  const [settlements, setSettlements] = useState<SettlementRow[]>([]);

  useEffect(() => {
    fetch("/api/restaurant/me")
      .then((r) => r.json())
      .then((json) => {
        if (json.success) {
          setAnalytics(json.data.analytics);
          setSettlements(json.data.restaurant.settlements || []);
        }
      });
  }, []);

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">Gross Food Sales</p>
            <p className="text-2xl font-bold mt-1">
              {formatCurrency(analytics?.totalSales || 0)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">Platform Commission</p>
            <p className="text-2xl font-bold mt-1 text-amber-600">
              {formatCurrency(analytics?.totalCommission || 0)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">Net Payout Earnings</p>
            <p className="text-2xl font-bold mt-1 text-success">
              {formatCurrency(analytics?.netEarnings || 0)}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Daily Revenue Breakdown</CardTitle>
        </CardHeader>
        <CardContent className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics?.chart || []}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="day" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip />
              <Bar dataKey="revenue" fill="#FF6B00" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Settlement History</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Reference</TableHead>
                <TableHead>Gross</TableHead>
                <TableHead>Fee</TableHead>
                <TableHead>Net Paid</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {settlements.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="text-center text-muted-foreground py-6"
                  >
                    No settlements processed yet.
                  </TableCell>
                </TableRow>
              ) : (
                settlements.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-mono text-xs">
                      {s.reference}
                    </TableCell>
                    <TableCell>{formatCurrency(Number(s.amount))}</TableCell>
                    <TableCell>{formatCurrency(Number(s.fee))}</TableCell>
                    <TableCell className="font-semibold">
                      {formatCurrency(Number(s.netAmount))}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={s.status === "PAID" ? "success" : "warning"}
                      >
                        {s.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDate(s.createdAt)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
