"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency } from "@/lib/utils";

interface AdminOrder {
  id: string;
  orderNumber: string;
  status: string;
  total: number;
  restaurant: { name: string };
  customer: { user: { firstName: string; lastName: string } };
  rider?: { id: string; user: { firstName: string; lastName: string } } | null;
}

interface RiderOption {
  id: string;
  user: { firstName: string; lastName: string };
}

interface RefundRow {
  id: string;
  amount: number;
  reason: string;
  status: string;
  order: { orderNumber: string };
}

interface TicketRow {
  id: string;
  ticketNumber: string;
  subject: string;
  status: string;
  user: { firstName: string; lastName: string; email: string };
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [riders, setRiders] = useState<RiderOption[]>([]);
  const [refunds, setRefunds] = useState<RefundRow[]>([]);
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [ticketReplies, setTicketReplies] = useState<Record<string, string>>({});

  const loadData = async () => {
    const res = await fetch("/api/admin/orders");
    const json = await res.json();
    if (json.success) {
      setOrders(json.data.orders);
      setRiders(json.data.availableRiders);
      setRefunds(json.data.refunds);
      setTickets(json.data.tickets);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const reassignRider = async (orderId: string, riderId: string) => {
    if (!riderId) return;
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "REASSIGN_RIDER", orderId, riderId }),
    });
    if (res.ok) {
      toast.success("Rider reassigned (manual override logged)");
      loadData();
    }
  };

  const processRefund = async (refundId: string, status: string) => {
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "PROCESS_REFUND", refundId, status }),
    });
    if (res.ok) {
      toast.success(`Refund ${status.toLowerCase()}`);
      loadData();
    }
  };

  const resolveTicket = async (ticketId: string) => {
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "RESOLVE_TICKET",
        ticketId,
        status: "RESOLVED",
        message: ticketReplies[ticketId] || "Resolved by Admin Support.",
      }),
    });
    if (res.ok) {
      toast.success("Ticket resolved");
      loadData();
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">
        Orders, Refunds &amp; Dispute Resolution
      </h2>

      <Tabs defaultValue="orders">
        <TabsList>
          <TabsTrigger value="orders">Orders ({orders.length})</TabsTrigger>
          <TabsTrigger value="refunds">Refunds ({refunds.length})</TabsTrigger>
          <TabsTrigger value="disputes">
            Support Disputes ({tickets.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="orders">
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order #</TableHead>
                  <TableHead>Restaurant</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Manual Rider Override</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="font-mono text-xs font-bold">
                      {o.orderNumber}
                    </TableCell>
                    <TableCell>{o.restaurant.name}</TableCell>
                    <TableCell className="text-xs">
                      {o.customer.user.firstName} {o.customer.user.lastName}
                    </TableCell>
                    <TableCell className="font-semibold">
                      {formatCurrency(Number(o.total))}
                    </TableCell>
                    <TableCell>
                      <Badge>{o.status}</Badge>
                    </TableCell>
                    <TableCell>
                      <select
                        value={o.rider?.id || ""}
                        onChange={(e) => reassignRider(o.id, e.target.value)}
                        className="h-8 rounded-md border bg-background px-2 text-xs"
                      >
                        <option value="">-- Assign Rider --</option>
                        {riders.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.user.firstName} {r.user.lastName}
                          </option>
                        ))}
                      </select>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="refunds">
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {refunds.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-xs font-bold">
                      {r.order.orderNumber}
                    </TableCell>
                    <TableCell>{formatCurrency(Number(r.amount))}</TableCell>
                    <TableCell className="text-xs max-w-xs truncate">
                      {r.reason}
                    </TableCell>
                    <TableCell>
                      <Badge>{r.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      {r.status === "PENDING" && (
                        <>
                          <Button
                            size="sm"
                            variant="success"
                            onClick={() => processRefund(r.id, "APPROVED")}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => processRefund(r.id, "REJECTED")}
                          >
                            Reject
                          </Button>
                        </>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="disputes" className="space-y-3">
          {tickets.map((t) => (
            <Card key={t.id} className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-bold text-sm">{t.subject}</span>
                  <p className="text-xs text-muted-foreground">
                    {t.ticketNumber} &bull; {t.user.firstName} {t.user.lastName}{" "}
                    ({t.user.email})
                  </p>
                </div>
                <Badge>{t.status}</Badge>
              </div>
              {t.status !== "RESOLVED" && (
                <div className="flex gap-2">
                  <Input
                    placeholder="Resolution note to customer..."
                    value={ticketReplies[t.id] || ""}
                    onChange={(e) =>
                      setTicketReplies((p) => ({ ...p, [t.id]: e.target.value }))
                    }
                  />
                  <Button size="sm" onClick={() => resolveTicket(t.id)}>
                    Resolve Dispute
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}
