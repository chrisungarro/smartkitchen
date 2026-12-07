"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

interface BannerRow {
  id: string;
  title: string;
  subtitle?: string | null;
  image: string;
}

interface CouponRow {
  id: string;
  code: string;
  discountType: string;
  discountValue: number;
  usedCount: number;
}

interface PageRow {
  id: string;
  slug: string;
  title: string;
}

export default function AdminContentPage() {
  const [banners, setBanners] = useState<BannerRow[]>([]);
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [pages, setPages] = useState<PageRow[]>([]);

  const [bTitle, setBTitle] = useState("");
  const [bSubtitle, setBSubtitle] = useState("");
  const [bImage, setBImage] = useState("");

  const [cCode, setCCode] = useState("");
  const [cValue, setCValue] = useState("15");

  const [pSlug, setPSlug] = useState("");
  const [pTitle, setPTitle] = useState("");
  const [pContent, setPContent] = useState("");

  const loadContent = async () => {
    const res = await fetch("/api/admin/content");
    const json = await res.json();
    if (json.success) {
      setBanners(json.data.banners);
      setCoupons(json.data.coupons);
      setPages(json.data.pages);
    }
  };

  useEffect(() => {
    loadContent();
  }, []);

  const createItem = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/admin/content", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      toast.success("Content saved");
      loadContent();
    } else {
      toast.error("Failed to save");
    }
  };

  const deleteItem = async (type: string, id: string) => {
    const res = await fetch(`/api/admin/content?type=${type}&id=${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast.success("Deleted");
      loadContent();
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Content, Banners &amp; Coupons</h2>

      <Tabs defaultValue="banners">
        <TabsList>
          <TabsTrigger value="banners">Banners ({banners.length})</TabsTrigger>
          <TabsTrigger value="coupons">Coupons ({coupons.length})</TabsTrigger>
          <TabsTrigger value="pages">Static Pages ({pages.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="banners" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Add Homepage Banner</CardTitle>
            </CardHeader>
            <CardContent className="grid sm:grid-cols-4 gap-3">
              <Input
                placeholder="Banner Title"
                value={bTitle}
                onChange={(e) => setBTitle(e.target.value)}
              />
              <Input
                placeholder="Subtitle"
                value={bSubtitle}
                onChange={(e) => setBSubtitle(e.target.value)}
              />
              <Input
                placeholder="Image URL"
                value={bImage}
                onChange={(e) => setBImage(e.target.value)}
              />
              <Button
                onClick={() => {
                  createItem({
                    type: "BANNER",
                    title: bTitle,
                    subtitle: bSubtitle,
                    image: bImage,
                  });
                  setBTitle("");
                  setBSubtitle("");
                  setBImage("");
                }}
              >
                Add Banner
              </Button>
            </CardContent>
          </Card>

          <div className="grid sm:grid-cols-2 gap-4">
            {banners.map((b) => (
              <Card key={b.id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-bold text-sm">{b.title}</p>
                  <p className="text-xs text-muted-foreground">{b.subtitle}</p>
                </div>
                <button
                  onClick={() => deleteItem("BANNER", b.id)}
                  className="text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="coupons" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Create Promo Coupon</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Input
                placeholder="Code (e.g. SAVE20)"
                className="w-48"
                value={cCode}
                onChange={(e) => setCCode(e.target.value)}
              />
              <Input
                type="number"
                placeholder="% Discount"
                className="w-32"
                value={cValue}
                onChange={(e) => setCValue(e.target.value)}
              />
              <Button
                onClick={() => {
                  createItem({
                    type: "COUPON",
                    code: cCode,
                    discountType: "PERCENTAGE",
                    discountValue: Number(cValue),
                  });
                  setCCode("");
                }}
              >
                Create Coupon
              </Button>
            </CardContent>
          </Card>

          <div className="grid sm:grid-cols-3 gap-4">
            {coupons.map((c) => (
              <Card key={c.id} className="p-4 flex items-center justify-between">
                <div>
                  <Badge>{c.code}</Badge>
                  <p className="text-xs text-muted-foreground mt-1">
                    {c.discountValue}% off &bull; Used {c.usedCount} times
                  </p>
                </div>
                <button
                  onClick={() => deleteItem("COUPON", c.id)}
                  className="text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="pages" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Create / Update Static Page</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <Input
                  placeholder="Slug (e.g. terms, privacy)"
                  value={pSlug}
                  onChange={(e) => setPSlug(e.target.value)}
                />
                <Input
                  placeholder="Page Title"
                  value={pTitle}
                  onChange={(e) => setPTitle(e.target.value)}
                />
              </div>
              <Textarea
                placeholder="Markdown or HTML content..."
                value={pContent}
                onChange={(e) => setPContent(e.target.value)}
              />
              <Button
                onClick={() => {
                  createItem({
                    type: "PAGE",
                    slug: pSlug,
                    title: pTitle,
                    content: pContent,
                  });
                  setPSlug("");
                  setPTitle("");
                  setPContent("");
                }}
              >
                Save Page
              </Button>
            </CardContent>
          </Card>

          <div className="space-y-2">
            {pages.map((p) => (
              <Card key={p.id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-sm">{p.title}</p>
                  <p className="text-xs text-muted-foreground">/{p.slug}</p>
                </div>
                <button
                  onClick={() => deleteItem("PAGE", p.id)}
                  className="text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
