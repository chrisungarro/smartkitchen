"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Wallet, ArrowUpRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";

interface SettlementItem {
  id: string;
  reference: string;
  netAmount: number;
  status: string;
  createdAt: string;
}

export default function RiderWalletPage() {
  const [balance, setBalance] = useState(0);
  const [settlements, setSettlements] = useState<SettlementItem[]>([]);
  const [amount, setAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadWallet = async () => {
    const res = await fetch("/api/rider/me");
    const json = await res.json();
    if (json.success && json.data.rider) {
      setBalance(Number(json.data.rider.walletBalance));
      setSettlements(json.data.rider.settlements || []);
    }
  };

  useEffect(() => {
    loadWallet();
  }, []);

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/rider/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestPayoutAmount: Number(amount) }),
      });
      const json = await res.json();
      if (res.ok) {
        toast.success("Payout request submitted");
        setAmount("");
        loadWallet();
      } else {
        toast.error(json.error || "Payout failed");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <Card className="bg-gradient-to-br from-neutral-900 to-neutral-800 text-white">
        <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-neutral-400 flex items-center gap-1.5">
              <Wallet className="h-4 w-4 text-primary" /> Available Wallet
              Balance
            </p>
            <p className="text-3xl font-extrabold mt-1">
              {formatCurrency(balance)}
            </p>
          </div>

          <form onSubmit={handleWithdraw} className="flex gap-2">
            <Input
              type="number"
              placeholder="Amount (₦)"
              className="bg-white/10 border-white/20 text-white placeholder:text-neutral-400 w-36"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
            <Button type="submit" isLoading={submitting}>
              Withdraw <ArrowUpRight className="ml-1 h-4 w-4" />
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Payout History</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {settlements.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              No withdrawal requests yet.
            </p>
          ) : (
            settlements.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between border-b pb-3 last:border-0"
              >
                <div>
                  <p className="font-mono text-xs font-semibold">
                    {s.reference}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(s.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold">
                    {formatCurrency(Number(s.netAmount))}
                  </span>
                  <Badge variant={s.status === "PAID" ? "success" : "warning"}>
                    {s.status}
                  </Badge>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
