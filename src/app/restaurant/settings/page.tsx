"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Save, FileCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

const DAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

export default function RestaurantSettingsPage() {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [phone, setPhone] = useState("");
  const [logo, setLogo] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [minimumOrder, setMinimumOrder] = useState("0");
  const [deliveryRadius, setDeliveryRadius] = useState("15");
  const [cacDoc, setCacDoc] = useState("");
  const [foodPermitDoc, setFoodPermitDoc] = useState("");
  const [verificationStatus, setVerificationStatus] = useState("PENDING");
  const [openingHours, setOpeningHours] = useState<
    Record<string, { open: string; close: string; isClosed: boolean }>
  >({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/restaurant/me")
      .then((r) => r.json())
      .then((json) => {
        if (json.success && json.data.restaurant) {
          const r = json.data.restaurant;
          setName(r.name || "");
          setDescription(r.description || "");
          setAddress(r.address || "");
          setCity(r.city || "");
          setPhone(r.phone || "");
          setLogo(r.logo || "");
          setCoverImage(r.coverImage || "");
          setMinimumOrder(String(r.minimumOrder || 0));
          setDeliveryRadius(String(r.deliveryRadius || 15));
          setVerificationStatus(r.verificationStatus || "PENDING");
          setOpeningHours(r.openingHours || {});
          const kyc = r.kycDocuments || {};
          setCacDoc(kyc.cacDocumentUrl || "");
          setFoodPermitDoc(kyc.foodPermitUrl || "");
        }
      });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/restaurant/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          address,
          city,
          phone,
          logo: logo || null,
          coverImage: coverImage || null,
          minimumOrder: Number(minimumOrder),
          deliveryRadius: Number(deliveryRadius),
          openingHours,
          kycDocuments: {
            cacDocumentUrl: cacDoc,
            foodPermitUrl: foodPermitDoc,
          },
        }),
      });
      if (res.ok) {
        toast.success("Restaurant settings saved");
      } else {
        toast.error("Failed to save settings");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">Restaurant Profile &amp; Branding</CardTitle>
          <Badge
            variant={verificationStatus === "APPROVED" ? "success" : "warning"}
          >
            KYC: {verificationStatus}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Restaurant Name</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Phone Number</Label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Address</Label>
              <Input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>City</Label>
              <Input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Logo URL</Label>
              <Input
                placeholder="https://..."
                value={logo}
                onChange={(e) => setLogo(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Cover Image URL</Label>
              <Input
                placeholder="https://..."
                value={coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Minimum Order (₦)</Label>
              <Input
                type="number"
                value={minimumOrder}
                onChange={(e) => setMinimumOrder(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Delivery Radius (km)</Label>
              <Input
                type="number"
                value={deliveryRadius}
                onChange={(e) => setDeliveryRadius(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <FileCheck className="h-5 w-5 text-primary" />
            KYC &amp; Compliance Documents
          </CardTitle>
        </CardHeader>
        <CardContent className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Business Registration / CAC Document URL</Label>
            <Input
              placeholder="https://cloudinary.com/..."
              value={cacDoc}
              onChange={(e) => setCacDoc(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Food Safety / Health Permit URL</Label>
            <Input
              placeholder="https://cloudinary.com/..."
              value={foodPermitDoc}
              onChange={(e) => setFoodPermitDoc(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Opening Hours</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {DAYS.map((day) => {
            const cfg = openingHours[day] || {
              open: "08:00",
              close: "22:00",
              isClosed: false,
            };
            return (
              <div
                key={day}
                className="flex flex-wrap items-center justify-between gap-3 border-b pb-2 last:border-0"
              >
                <span className="capitalize font-medium text-sm w-28">
                  {day}
                </span>
                <div className="flex items-center gap-2">
                  <Input
                    type="time"
                    className="w-32 h-9"
                    value={cfg.open}
                    disabled={cfg.isClosed}
                    onChange={(e) =>
                      setOpeningHours((p) => ({
                        ...p,
                        [day]: { ...cfg, open: e.target.value },
                      }))
                    }
                  />
                  <span className="text-xs text-muted-foreground">to</span>
                  <Input
                    type="time"
                    className="w-32 h-9"
                    value={cfg.close}
                    disabled={cfg.isClosed}
                    onChange={(e) =>
                      setOpeningHours((p) => ({
                        ...p,
                        [day]: { ...cfg, close: e.target.value },
                      }))
                    }
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant={cfg.isClosed ? "destructive" : "outline"}
                    onClick={() =>
                      setOpeningHours((p) => ({
                        ...p,
                        [day]: { ...cfg, isClosed: !cfg.isClosed },
                      }))
                    }
                  >
                    {cfg.isClosed ? "Closed" : "Open"}
                  </Button>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Button type="submit" size="lg" isLoading={saving}>
        <Save className="h-4 w-4 mr-2" /> Save All Settings
      </Button>
    </form>
  );
}
