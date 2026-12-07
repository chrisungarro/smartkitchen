"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  MapPin,
  CreditCard,
  Tag,
  Plus,
  ShoppingBag,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { useCartStore } from "@/store/cart-store";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

interface AddressItem {
  id: string;
  label: string;
  address: string;
  city: string;
  state: string;
  isDefault: boolean;
}

const PAYMENT_OPTIONS = [
  { id: "PAYSTACK", label: "Paystack", desc: "Cards, Bank Transfer, USSD" },
  { id: "FLUTTERWAVE", label: "Flutterwave", desc: "Card & Mobile Money" },
  { id: "STRIPE", label: "Stripe", desc: "International Cards" },
  { id: "CASH", label: "Cash on Delivery", desc: "Pay rider upon arrival" },
] as const;

export default function CheckoutPage() {
  const router = useRouter();
  const { items, restaurantId, restaurantName, getSubtotal, clearCart } =
    useCartStore();

  const [addresses, setAddresses] = useState<AddressItem[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<string>("PAYSTACK");
  const [couponCode, setCouponCode] = useState("");
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [isPlacing, setIsPlacing] = useState(false);

  // Add address modal
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [newLabel, setNewLabel] = useState("Home");
  const [newAddress, setNewAddress] = useState("");
  const [newCity, setNewCity] = useState("Lagos");
  const [newState, setNewState] = useState("Lagos");

  useEffect(() => {
    fetch("/api/addresses")
      .then((r) => r.json())
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setAddresses(res.data);
          const def = res.data.find((a: AddressItem) => a.isDefault) || res.data[0];
          if (def) setSelectedAddressId(def.id);
        }
      })
      .catch(() => {});
  }, []);

  const subtotal = getSubtotal();
  const deliveryFee = items.length > 0 ? 1000 : 0;
  const serviceFee = Math.round(subtotal * 0.05);
  const total = subtotal + deliveryFee + serviceFee;

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: newLabel,
          address: newAddress,
          city: newCity,
          state: newState,
          latitude: 6.4474,
          longitude: 3.4706,
          isDefault: addresses.length === 0,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to save address");
        return;
      }
      setAddresses((prev) => [json.data, ...prev]);
      setSelectedAddressId(json.data.id);
      setShowAddAddress(false);
      setNewAddress("");
      toast.success("Delivery address added");
    } catch {
      toast.error("Could not save address");
    }
  };

  const handlePlaceOrder = async () => {
    if (!restaurantId || items.length === 0) {
      toast.error("Your cart is empty");
      return;
    }
    if (!selectedAddressId) {
      toast.error("Please select or add a delivery address");
      return;
    }

    setIsPlacing(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantId,
          deliveryAddressId: selectedAddressId,
          paymentMethod,
          couponCode: couponCode.trim() || undefined,
          specialInstructions: specialInstructions.trim() || undefined,
          items: items.map((entry) => ({
            menuItemId: entry.menuItem.id,
            quantity: entry.quantity,
            options: entry.selectedOptions,
            specialInstructions: entry.specialInstructions,
          })),
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to place order");
        return;
      }

      clearCart();
      toast.success(`Order ${json.data.orderNumber} confirmed!`);
      router.push(`/orders/${json.data.id}`);
    } catch {
      toast.error("Something went wrong placing your order");
    } finally {
      setIsPlacing(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold tracking-tight mb-6">Checkout</h1>

        {items.length === 0 ? (
          <Card className="p-12 text-center space-y-4">
            <ShoppingBag className="h-12 w-12 mx-auto text-muted-foreground" />
            <p className="text-lg font-semibold">Your cart is empty</p>
            <Button onClick={() => router.push("/restaurants")}>
              Browse Restaurants
            </Button>
          </Card>
        ) : (
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              {/* Delivery Address */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-primary" />
                    Delivery Address
                  </CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowAddAddress(true)}
                  >
                    <Plus className="h-4 w-4 mr-1" /> Add New
                  </Button>
                </CardHeader>
                <CardContent className="space-y-3">
                  {addresses.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No saved addresses yet. Add one to continue.
                    </p>
                  ) : (
                    <div className="grid sm:grid-cols-2 gap-3">
                      {addresses.map((addr) => (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => setSelectedAddressId(addr.id)}
                          className={`text-left rounded-xl border p-3.5 transition-all ${
                            selectedAddressId === addr.id
                              ? "border-primary bg-primary/5 ring-1 ring-primary"
                              : "hover:bg-muted/50"
                          }`}
                        >
                          <p className="font-semibold text-sm">{addr.label}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {addr.address}, {addr.city}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Payment Method */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <CreditCard className="h-5 w-5 text-primary" />
                    Payment Method
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid sm:grid-cols-2 gap-3">
                  {PAYMENT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPaymentMethod(opt.id)}
                      className={`text-left rounded-xl border p-3.5 transition-all ${
                        paymentMethod === opt.id
                          ? "border-primary bg-primary/5 ring-1 ring-primary"
                          : "hover:bg-muted/50"
                      }`}
                    >
                      <p className="font-semibold text-sm">{opt.label}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {opt.desc}
                      </p>
                    </button>
                  ))}
                </CardContent>
              </Card>

              {/* Delivery Instructions */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">
                    Delivery Instructions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Textarea
                    placeholder="Gate code, call upon arrival, drop at reception..."
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                  />
                </CardContent>
              </Card>
            </div>

            {/* Order Summary */}
            <div className="space-y-6">
              <Card className="sticky top-24">
                <CardHeader>
                  <CardTitle className="text-lg">
                    Order Summary ({restaurantName})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2.5 max-h-60 overflow-y-auto">
                    {items.map((entry) => {
                      const unit =
                        (entry.menuItem.discountPrice ?? entry.menuItem.price) +
                        entry.optionsPrice;
                      return (
                        <div
                          key={entry.key}
                          className="flex justify-between text-sm"
                        >
                          <span className="text-muted-foreground">
                            {entry.quantity}x {entry.menuItem.name}
                          </span>
                          <span className="font-medium">
                            {formatCurrency(unit * entry.quantity)}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <Separator />

                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Promo code (WELCOME20)"
                        className="pl-9 h-9 text-xs"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between text-muted-foreground">
                      <span>Subtotal</span>
                      <span>{formatCurrency(subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>Delivery Fee</span>
                      <span>{formatCurrency(deliveryFee)}</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>Service Fee (5%)</span>
                      <span>{formatCurrency(serviceFee)}</span>
                    </div>
                    <Separator className="my-2" />
                    <div className="flex justify-between text-base font-bold">
                      <span>Total</span>
                      <span className="text-primary">
                        {formatCurrency(total)}
                      </span>
                    </div>
                  </div>

                  <Button
                    className="w-full h-11"
                    onClick={handlePlaceOrder}
                    isLoading={isPlacing}
                  >
                    Place Order <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>

                  <p className="text-[11px] text-center text-muted-foreground flex items-center justify-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5 text-success" />
                    Secured encrypted checkout
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </main>

      <Dialog open={showAddAddress} onOpenChange={setShowAddAddress}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Delivery Address</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddAddress} className="space-y-3">
            <div className="space-y-1">
              <Label>Label (e.g. Home, Office)</Label>
              <Input
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label>Street Address</Label>
              <Input
                placeholder="14 Admiralty Way, Lekki Phase 1"
                value={newAddress}
                onChange={(e) => setNewAddress(e.target.value)}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>City</Label>
                <Input
                  value={newCity}
                  onChange={(e) => setNewCity(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>State</Label>
                <Input
                  value={newState}
                  onChange={(e) => setNewState(e.target.value)}
                  required
                />
              </div>
            </div>
            <DialogFooter className="pt-2">
              <Button type="submit">Save Address</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}
