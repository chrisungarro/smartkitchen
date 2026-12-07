"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Tag, Plus, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

interface PromotionItem {
  id: string;
  title: string;
  description?: string | null;
  discountType: string;
  discountValue: number;
  isActive: boolean;
  endsAt: string;
}

export default function RestaurantPromotionsPage() {
  const [promos, setPromos] = useState<PromotionItem[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState("PERCENTAGE");
  const [discountValue, setDiscountValue] = useState("15");

  const loadPromos = async () => {
    const res = await fetch("/api/restaurant/me");
    const json = await res.json();
    if (json.success) {
      setPromos(json.data.restaurant.promotions || []);
    }
  };

  useEffect(() => {
    loadPromos();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/restaurant/promotions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        description,
        discountType,
        discountValue: Number(discountValue),
      }),
    });
    if (res.ok) {
      toast.success("Promotion created");
      setTitle("");
      setDescription("");
      loadPromos();
    } else {
      toast.error("Failed to create promotion");
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/restaurant/promotions?id=${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast.success("Promotion deleted");
      loadPromos();
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Plus className="h-5 w-5 text-primary" />
            Create Promotion
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid sm:grid-cols-4 gap-3">
            <div className="space-y-1 sm:col-span-2">
              <Label>Promotion Title</Label>
              <Input
                placeholder="Weekend Jollof Special"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label>Type</Label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value)}
                className="w-full h-10 rounded-lg border bg-background px-3 text-sm"
              >
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FIXED">Fixed Amount (₦)</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label>Value</Label>
              <Input
                type="number"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                required
              />
            </div>
            <div className="sm:col-span-3">
              <Input
                placeholder="Brief description (optional)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <Button type="submit">Launch Promo</Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {promos.map((p) => (
          <Card key={p.id} className="p-5 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between">
                <Badge className="bg-primary/10 text-primary border-0">
                  <Tag className="h-3 w-3 mr-1" />
                  {p.discountType === "PERCENTAGE"
                    ? `${p.discountValue}% OFF`
                    : `₦${p.discountValue} OFF`}
                </Badge>
                <button
                  onClick={() => handleDelete(p.id)}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <h3 className="font-bold text-base mt-2">{p.title}</h3>
              {p.description && (
                <p className="text-xs text-muted-foreground mt-1">
                  {p.description}
                </p>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Ends {formatDate(p.endsAt)}
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
}
