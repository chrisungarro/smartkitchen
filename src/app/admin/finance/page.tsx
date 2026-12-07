"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  netAmount: number;
  status: string;
  createdAt: string;
  restaurant?: { name: string } | null;
  rider?: { user: { firstName: string; lastName: string } } | null;
}

interface PaymentRow {
  id: string;
  provider: string;
  reference: string;
  amount: number;
  status: string;
  createdAt: string;
  order: { orderNumber: string };
}

export default function AdminFinancePage() {
  const [settlements, setSettlements] = useState<SettlementRow[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);

  const loadFinance = async () => {
    const res = await fetch("/api/admin/finance");
    const json = await res.json();
    if (json.success) {
      setSettlements(json.data.settlements);
      setPayments(json.data.payments);
    }
  };

  useEffect(() => {
    loadFinance();
  }, []);

  const markPaid = async (settlementId: string) => {
    const res = await fetch("/api/admin/finance", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settlementId, status: "PAID" }),
    });
    if (res.ok) {
      toast.success("Settlement marked as PAID");
      loadFinance();
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">
        Financial Management &amp; Settlements
      </h2>

      <Tabs defaultValue="settlements">
        <TabsList>
          <TabsTrigger value="settlements">
            Settlements ({settlements.length})
          </TabsTrigger>
          <TabsTrigger value="payments">
            Transactions ({payments.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="settlements">
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reference</TableHead>
                  <TableHead>Recipient</TableHead>
                  <TableHead>Net Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {settlements.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-mono text-xs">
                      {s.reference}
                    </TableCell>
                    <TableCell>
                      {s.restaurant?.name ||
                        (s.rider
                          ? `${s.rider.user.firstName} ${s.rider.user.lastName}`
                          : "Partner")}
                    </TableCell>
                    <TableCell className="font-semibold">
                      {formatCurrency(Number(s.netAmount))}
                    </TableCell>
                    <TableCell>
                      <Badge variant={s.status === "PAID" ? "success" : "warning"}>
                        {s.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDate(s.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      {s.status !== "PAID" && (
                        <Button
                          size="sm"
                          variant="success"
                          onClick={() => markPaid(s.id)}
                        >
                          Mark Paid
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="payments">
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order #</TableHead>
                  <TableHead>Provider</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-mono text-xs font-bold">
                      {p.order.orderNumber}
                    </TableCell>
                    <TableCell>{p.provider}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {p.reference}
                    </TableCell>
                    <TableCell className="font-semibold">
                      {formatCurrency(Number(p.amount))}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          p.status === "SUCCESS" ? "success" : "warning"
                        }
                      >
                        {p.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDate(p.createdAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
