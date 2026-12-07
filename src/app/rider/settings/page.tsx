"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Save, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

export default function RiderSettingsPage() {
  const [vehicleType, setVehicleType] = useState("MOTORCYCLE");
  const [vehiclePlate, setVehiclePlate] = useState("");
  const [vehicleModel, setVehicleModel] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [serviceArea, setServiceArea] = useState("");
  const [idDocUrl, setIdDocUrl] = useState("");
  const [licenseDocUrl, setLicenseDocUrl] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [verificationStatus, setVerificationStatus] = useState("PENDING");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/rider/me")
      .then((r) => r.json())
      .then((json) => {
        if (json.success && json.data.rider) {
          const r = json.data.rider;
          setVehicleType(r.vehicleType || "MOTORCYCLE");
          setVehiclePlate(r.vehiclePlate || "");
          setVehicleModel(r.vehicleModel || "");
          setLicenseNumber(r.licenseNumber || "");
          setServiceArea(r.serviceArea || "");
          setVerificationStatus(r.verificationStatus || "PENDING");
          const docs = r.documents || {};
          setIdDocUrl(docs.idCardUrl || "");
          setLicenseDocUrl(docs.licenseUrl || "");
          const bank = r.bankDetails || {};
          setBankName(bank.bankName || "");
          setAccountNumber(bank.accountNumber || "");
        }
      });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/rider/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vehicleType,
          vehiclePlate,
          vehicleModel,
          licenseNumber,
          serviceArea,
          documents: { idCardUrl: idDocUrl, licenseUrl: licenseDocUrl },
          bankDetails: { bankName, accountNumber },
        }),
      });
      if (res.ok) {
        toast.success("Rider profile & documents updated");
      } else {
        toast.error("Failed to save");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-3xl">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">Vehicle &amp; Service Area</CardTitle>
          <Badge
            variant={verificationStatus === "APPROVED" ? "success" : "warning"}
          >
            KYC: {verificationStatus}
          </Badge>
        </CardHeader>
        <CardContent className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Vehicle Type</Label>
            <select
              value={vehicleType}
              onChange={(e) => setVehicleType(e.target.value)}
              className="w-full h-10 rounded-lg border bg-background px-3 text-sm"
            >
              <option value="MOTORCYCLE">Motorcycle</option>
              <option value="BICYCLE">Bicycle</option>
              <option value="CAR">Car</option>
              <option value="VAN">Van</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label>Plate Number</Label>
            <Input
              value={vehiclePlate}
              onChange={(e) => setVehiclePlate(e.target.value)}
              placeholder="LSD-452-AB"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Vehicle Model</Label>
            <Input
              value={vehicleModel}
              onChange={(e) => setVehicleModel(e.target.value)}
              placeholder="Bajaj Boxer"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Preferred Service Area</Label>
            <Input
              value={serviceArea}
              onChange={(e) => setServiceArea(e.target.value)}
              placeholder="Lekki & Victoria Island"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            Identity Verification &amp; Bank Details
          </CardTitle>
        </CardHeader>
        <CardContent className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Driver&apos;s License Number</Label>
            <Input
              value={licenseNumber}
              onChange={(e) => setLicenseNumber(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Government ID Document URL</Label>
            <Input
              value={idDocUrl}
              onChange={(e) => setIdDocUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>
          <div className="space-y-1.5">
            <Label>Driver&apos;s License Document URL</Label>
            <Input
              value={licenseDocUrl}
              onChange={(e) => setLicenseDocUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>
          <div className="space-y-1.5">
            <Label>Bank Name</Label>
            <Input
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder="GTBank"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Bank Account Number</Label>
            <Input
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder="0123456789"
            />
          </div>
        </CardContent>
      </Card>

      <Button type="submit" size="lg" isLoading={saving}>
        <Save className="h-4 w-4 mr-2" /> Save Rider Profile
      </Button>
    </form>
  );
}
