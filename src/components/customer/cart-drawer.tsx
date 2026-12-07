"use client";

import { useRouter } from "next/navigation";
import { ShoppingBag, Trash2, Plus, Minus, ArrowRight } from "lucide-react";
import { useCartStore } from "@/store/cart-store";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";

export function CartDrawer() {
  const router = useRouter();
  const {
    items,
    restaurantName,
    isOpen,
    setOpen,
    updateQuantity,
    removeItem,
    clearCart,
    getSubtotal,
  } = useCartStore();

  const subtotal = getSubtotal();
  const deliveryFee = items.length > 0 ? 1000 : 0;
  const serviceFee = Math.round(subtotal * 0.05);
  const total = subtotal + deliveryFee + serviceFee;

  const handleCheckout = () => {
    setOpen(false);
    router.push("/checkout");
  };

  return (
    <Sheet open={isOpen} onOpenChange={setOpen}>
      <SheetContent className="flex flex-col w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-primary" />
            Your Cart
          </SheetTitle>
          <SheetDescription>
            {restaurantName
              ? `Ordering from ${restaurantName}`
              : "Add delicious meals to get started"}
          </SheetDescription>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-12 space-y-4">
            <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center">
              <ShoppingBag className="h-10 w-10 text-muted-foreground" />
            </div>
            <div>
              <p className="font-semibold text-lg">Your cart is empty</p>
              <p className="text-sm text-muted-foreground mt-1">
                Explore restaurants and add items to your cart.
              </p>
            </div>
            <Button
              onClick={() => {
                setOpen(false);
                router.push("/restaurants");
              }}
            >
              Browse Restaurants
            </Button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto py-4 space-y-4">
              {items.map((entry) => {
                const unitPrice =
                  (entry.menuItem.discountPrice ?? entry.menuItem.price) +
                  entry.optionsPrice;
                const optionNames = Object.values(entry.selectedOptions).flat();

                return (
                  <div
                    key={entry.key}
                    className="flex gap-3 rounded-xl border p-3 bg-card"
                  >
                    {entry.menuItem.image && (
                      <img
                        src={entry.menuItem.image}
                        alt={entry.menuItem.name}
                        className="h-16 w-16 rounded-lg object-cover shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-medium text-sm truncate">
                          {entry.menuItem.name}
                        </h4>
                        <button
                          onClick={() => removeItem(entry.key)}
                          className="text-muted-foreground hover:text-destructive transition-colors"
                          aria-label="Remove item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      {optionNames.length > 0 && (
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                          + {optionNames.join(", ")}
                        </p>
                      )}
                      {entry.specialInstructions && (
                        <p className="text-xs italic text-muted-foreground mt-0.5 line-clamp-1">
                          &ldquo;{entry.specialInstructions}&rdquo;
                        </p>
                      )}
                      <div className="flex items-center justify-between mt-2">
                        <span className="font-semibold text-sm text-primary">
                          {formatCurrency(unitPrice * entry.quantity)}
                        </span>
                        <div className="flex items-center gap-1.5 bg-muted rounded-lg p-0.5">
                          <button
                            onClick={() =>
                              updateQuantity(entry.key, entry.quantity - 1)
                            }
                            className="h-6 w-6 flex items-center justify-center rounded-md hover:bg-background"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="text-xs font-semibold w-5 text-center">
                            {entry.quantity}
                          </span>
                          <button
                            onClick={() =>
                              updateQuantity(entry.key, entry.quantity + 1)
                            }
                            className="h-6 w-6 flex items-center justify-center rounded-md hover:bg-background"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border-t pt-4 space-y-3">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Est. Delivery Fee</span>
                  <span>{formatCurrency(deliveryFee)}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Service Fee (5%)</span>
                  <span>{formatCurrency(serviceFee)}</span>
                </div>
                <Separator className="my-2" />
                <div className="flex justify-between font-bold text-base">
                  <span>Total</span>
                  <span className="text-primary">{formatCurrency(total)}</span>
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={clearCart}
                  className="shrink-0"
                >
                  Clear
                </Button>
                <Button className="w-full" onClick={handleCheckout}>
                  Proceed to Checkout
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
