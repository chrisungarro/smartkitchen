"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Star, Send } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/utils";

interface ReviewRow {
  id: string;
  rating: number;
  comment?: string | null;
  response?: string | null;
  createdAt: string;
  user: { firstName: string; lastName: string };
}

export default function RestaurantReviewsPage() {
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [replies, setReplies] = useState<Record<string, string>>({});

  const loadReviews = async () => {
    const res = await fetch("/api/restaurant/me");
    const json = await res.json();
    if (json.success) {
      setReviews(json.data.restaurant.reviews || []);
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const submitReply = async (reviewId: string) => {
    const response = replies[reviewId];
    if (!response?.trim()) return;
    const res = await fetch("/api/restaurant/reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reviewId, response }),
    });
    if (res.ok) {
      toast.success("Reply posted");
      loadReviews();
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Customer Ratings &amp; Reviews</h2>
      {reviews.length === 0 ? (
        <Card className="p-12 text-center text-muted-foreground">
          No customer reviews yet.
        </Card>
      ) : (
        reviews.map((r) => (
          <Card key={r.id}>
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-sm">
                    {r.user.firstName} {r.user.lastName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(r.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-1 text-amber-500 font-bold">
                  <Star className="h-4 w-4 fill-current" />
                  {r.rating}.0
                </div>
              </div>
              {r.comment && <p className="text-sm">{r.comment}</p>}
              {r.response ? (
                <div className="rounded-lg bg-muted p-3 text-sm">
                  <span className="font-semibold">Your reply: </span>
                  {r.response}
                </div>
              ) : (
                <div className="flex gap-2 pt-2">
                  <Input
                    placeholder="Write a reply to this customer..."
                    value={replies[r.id] || ""}
                    onChange={(e) =>
                      setReplies((p) => ({ ...p, [r.id]: e.target.value }))
                    }
                  />
                  <Button size="sm" onClick={() => submitReply(r.id)}>
                    <Send className="h-4 w-4 mr-1" /> Reply
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
