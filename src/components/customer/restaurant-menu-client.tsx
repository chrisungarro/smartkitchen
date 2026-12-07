"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus, Minus, Star, Clock, MapPin, ShoppingBag } from "lucide-react";
import { useCartStore } from "@/store/cart-store";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

export interface MenuOptionChoice {
  id: string;
  name: string;
  price: number;
}

export interface MenuOptionGroup {
  id: string;
  name: string;
  required: boolean;
  maxSelections: number;
  choices: MenuOptionChoice[];
}

export interface MenuItemDTO {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  discountPrice?: number | null;
  image?: string | null;
  isAvailable: boolean;
  preparationTime: number;
  options?: MenuOptionGroup[] | null;
}

export interface MenuCategoryDTO {
  id: string;
  name: string;
  description?: string | null;
  items: MenuItemDTO[];
}

interface RestaurantMenuClientProps {
  restaurant: {
    id: string;
    name: string;
    description?: string | null;
    logo?: string | null;
    coverImage?: string | null;
    address: string;
    city: string;
    cuisine: string[];
    averageDeliveryTime: number;
    minimumOrder: number;
    rating: number;
    totalRatings: number;
    isOpen: boolean;
  };
  categories: MenuCategoryDTO[];
  reviews: {
    id: string;
    rating: number;
    comment?: string | null;
    response?: string | null;
    userName: string;
    createdAt: string;
  }[];
}

export function RestaurantMenuClient({
  restaurant,
  categories,
  reviews,
}: RestaurantMenuClientProps) {
  const { addItem, replaceCartAndAdd } = useCartStore();
  const [activeCategory, setActiveCategory] = useState(
    categories[0]?.id || "all"
  );
  const [selectedItem, setSelectedItem] = useState<MenuItemDTO | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [selectedOptions, setSelectedOptions] = useState<
    Record<string, string[]>
  >({});
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [conflictItem, setConflictItem] = useState<{
    item: MenuItemDTO;
    quantity: number;
    options: Record<string, string[]>;
    optionsPrice: number;
    instructions: string;
  } | null>(null);

  const openItemModal = (item: MenuItemDTO) => {
    setSelectedItem(item);
    setQuantity(1);
    setSelectedOptions({});
    setSpecialInstructions("");
  };

  const toggleOptionChoice = (
    group: MenuOptionGroup,
    choiceName: string
  ) => {
    setSelectedOptions((prev) => {
      const current = prev[group.name] || [];
      if (current.includes(choiceName)) {
        return {
          ...prev,
          [group.name]: current.filter((c) => c !== choiceName),
        };
      }
      if (group.maxSelections === 1) {
        return { ...prev, [group.name]: [choiceName] };
      }
      if (current.length >= group.maxSelections) {
        toast.info(`Maximum ${group.maxSelections} selections for ${group.name}`);
        return prev;
      }
      return { ...prev, [group.name]: [...current, choiceName] };
    });
  };

  const computeOptionsPrice = (item: MenuItemDTO) => {
    if (!item.options) return 0;
    let total = 0;
    for (const group of item.options) {
      const chosen = selectedOptions[group.name] || [];
      for (const cName of chosen) {
        const found = group.choices.find((c) => c.name === cName);
        if (found) total += found.price;
      }
    }
    return total;
  };

  const handleAddToCart = () => {
    if (!selectedItem) return;

    if (!restaurant.isOpen) {
      toast.error("This restaurant is currently closed");
      return;
    }

    const optionsPrice = computeOptionsPrice(selectedItem);
    const result = addItem(
      {
        id: selectedItem.id,
        name: selectedItem.name,
        price: selectedItem.price,
        discountPrice: selectedItem.discountPrice,
        image: selectedItem.image,
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
      },
      quantity,
      selectedOptions,
      optionsPrice,
      specialInstructions
    );

    if (result.conflict) {
      setConflictItem({
        item: selectedItem,
        quantity,
        options: selectedOptions,
        optionsPrice,
        instructions: specialInstructions,
      });
      setSelectedItem(null);
      return;
    }

    toast.success(`${selectedItem.name} added to cart`);
    setSelectedItem(null);
  };

  const handleConfirmReplace = () => {
    if (!conflictItem) return;
    replaceCartAndAdd(
      {
        id: conflictItem.item.id,
        name: conflictItem.item.name,
        price: conflictItem.item.price,
        discountPrice: conflictItem.item.discountPrice,
        image: conflictItem.item.image,
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
      },
      conflictItem.quantity,
      conflictItem.options,
      conflictItem.optionsPrice,
      conflictItem.instructions
    );
    toast.success(`Cart updated with ${conflictItem.item.name}`);
    setConflictItem(null);
  };

  return (
    <div className="pb-16">
      {/* Restaurant Hero Banner */}
      <div className="relative h-56 sm:h-72 w-full bg-muted overflow-hidden">
        <img
          src={
            restaurant.coverImage ||
            "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200"
          }
          alt={restaurant.name}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
      </div>

      <div className="container mx-auto px-4 -mt-16 relative z-10 space-y-8">
        {/* Restaurant Info Card */}
        <Card className="p-6 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              {restaurant.logo && (
                <img
                  src={restaurant.logo}
                  alt={restaurant.name}
                  className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl object-cover border shadow-sm shrink-0"
                />
              )}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-bold">
                    {restaurant.name}
                  </h1>
                  <Badge variant={restaurant.isOpen ? "success" : "destructive"}>
                    {restaurant.isOpen ? "Open" : "Closed"}
                  </Badge>
                </div>
                {restaurant.description && (
                  <p className="text-sm text-muted-foreground max-w-2xl">
                    {restaurant.description}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-muted-foreground pt-1">
                  <span className="flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                    <Star className="h-4 w-4 fill-current" />
                    {restaurant.rating.toFixed(1)} ({restaurant.totalRatings}{" "}
                    ratings)
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-4 w-4 text-primary" />
                    {restaurant.averageDeliveryTime} min
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    {restaurant.address}, {restaurant.city}
                  </span>
                </div>
              </div>
            </div>

            {restaurant.minimumOrder > 0 && (
              <div className="text-left sm:text-right shrink-0">
                <p className="text-xs text-muted-foreground">Minimum Order</p>
                <p className="font-bold text-base">
                  {formatCurrency(restaurant.minimumOrder)}
                </p>
              </div>
            )}
          </div>
        </Card>

        {/* Category Tabs */}
        {categories.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-1 sticky top-16 z-20 bg-background/95 backdrop-blur py-2">
            {categories.map((cat) => (
              <Button
                key={cat.id}
                variant={activeCategory === cat.id ? "default" : "outline"}
                size="sm"
                className="rounded-full shrink-0"
                onClick={() => {
                  setActiveCategory(cat.id);
                  document
                    .getElementById(`cat-${cat.id}`)
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              >
                {cat.name} ({cat.items.length})
              </Button>
            ))}
          </div>
        )}

        {/* Menu Sections */}
        <div className="space-y-10">
          {categories.map((cat) => (
            <section key={cat.id} id={`cat-${cat.id}`} className="space-y-4">
              <h2 className="text-xl font-bold">{cat.name}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {cat.items.map((item) => (
                  <Card
                    key={item.id}
                    className="p-4 flex gap-4 justify-between items-center cursor-pointer hover:border-primary/50 transition-colors"
                    onClick={() => item.isAvailable && openItemModal(item)}
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-base truncate">
                          {item.name}
                        </h3>
                        {!item.isAvailable && (
                          <Badge variant="secondary" className="text-[10px]">
                            Sold out
                          </Badge>
                        )}
                      </div>
                      {item.description && (
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {item.description}
                        </p>
                      )}
                      <div className="flex items-center gap-2 pt-1">
                        <span className="font-bold text-primary">
                          {formatCurrency(item.discountPrice ?? item.price)}
                        </span>
                        {item.discountPrice && (
                          <span className="text-xs line-through text-muted-foreground">
                            {formatCurrency(item.price)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="relative shrink-0">
                      {item.image && (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-24 w-24 rounded-xl object-cover"
                        />
                      )}
                      {item.isAvailable && (
                        <Button
                          size="icon"
                          className="h-8 w-8 rounded-full shadow-md absolute -bottom-2 -right-2"
                          onClick={(e) => {
                            e.stopPropagation();
                            openItemModal(item);
                          }}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          ))}
        </div>

        {/* Reviews */}
        {reviews.length > 0 && (
          <section className="space-y-4 pt-6 border-t">
            <h2 className="text-xl font-bold">Customer Reviews</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reviews.map((rev) => (
                <Card key={rev.id} className="p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">
                      {rev.userName}
                    </span>
                    <div className="flex items-center gap-1 text-amber-500 text-xs font-bold">
                      <Star className="h-3.5 w-3.5 fill-current" />
                      {rev.rating}.0
                    </div>
                  </div>
                  {rev.comment && (
                    <p className="text-sm text-muted-foreground">
                      {rev.comment}
                    </p>
                  )}
                  {rev.response && (
                    <div className="rounded-lg bg-muted p-2.5 text-xs">
                      <span className="font-semibold">Kitchen reply: </span>
                      {rev.response}
                    </div>
                  )}
                </Card>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Item Customization Modal */}
      <Dialog
        open={!!selectedItem}
        onOpenChange={(open) => !open && setSelectedItem(null)}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          {selectedItem && (
            <>
              {selectedItem.image && (
                <div className="h-48 -mx-6 -mt-6 mb-2 overflow-hidden rounded-t-xl">
                  <img
                    src={selectedItem.image}
                    alt={selectedItem.name}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              <DialogHeader>
                <DialogTitle>{selectedItem.name}</DialogTitle>
                <DialogDescription>
                  {selectedItem.description}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-2">
                {Array.isArray(selectedItem.options) &&
                  selectedItem.options.map((group) => (
                    <div key={group.id} className="space-y-2 border-t pt-3">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm">
                          {group.name}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {group.required ? "Required" : "Optional"} (Max{" "}
                          {group.maxSelections})
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {group.choices.map((choice) => {
                          const isChecked = (
                            selectedOptions[group.name] || []
                          ).includes(choice.name);
                          return (
                            <button
                              key={choice.id}
                              type="button"
                              onClick={() =>
                                toggleOptionChoice(group, choice.name)
                              }
                              className={`w-full flex items-center justify-between rounded-lg border p-2.5 text-sm transition-colors ${
                                isChecked
                                  ? "border-primary bg-primary/5 font-medium"
                                  : "hover:bg-muted/50"
                              }`}
                            >
                              <span>{choice.name}</span>
                              <span className="text-primary font-semibold">
                                +{formatCurrency(choice.price)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                <div className="space-y-1.5 pt-2">
                  <label className="text-sm font-medium">
                    Special Instructions
                  </label>
                  <Textarea
                    placeholder="e.g. No onions, extra spicy..."
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                  />
                </div>
              </div>

              <DialogFooter className="flex-row items-center justify-between gap-4 pt-2 border-t">
                <div className="flex items-center gap-2 border rounded-lg p-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span className="font-bold w-6 text-center">{quantity}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => setQuantity(quantity + 1)}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>

                <Button className="flex-1" onClick={handleAddToCart}>
                  <ShoppingBag className="mr-2 h-4 w-4" />
                  Add{" "}
                  {formatCurrency(
                    ((selectedItem.discountPrice ?? selectedItem.price) +
                      computeOptionsPrice(selectedItem)) *
                      quantity
                  )}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Cart Conflict Dialog */}
      <Dialog
        open={!!conflictItem}
        onOpenChange={(open) => !open && setConflictItem(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Start a new cart?</DialogTitle>
            <DialogDescription>
              Your cart currently has items from another restaurant. Replace
              your cart with items from {restaurant.name}?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConflictItem(null)}>
              Keep existing cart
            </Button>
            <Button onClick={handleConfirmReplace}>Replace cart</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
