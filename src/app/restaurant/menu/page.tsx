"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Plus, Trash2, Edit2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { formatCurrency } from "@/lib/utils";

interface MenuItemRow {
  id: string;
  categoryId: string;
  name: string;
  description?: string | null;
  price: number;
  discountPrice?: number | null;
  image?: string | null;
  isAvailable: boolean;
  preparationTime: number;
}

interface MenuCategoryRow {
  id: string;
  name: string;
  items: MenuItemRow[];
}

export default function RestaurantMenuPage() {
  const [categories, setCategories] = useState<MenuCategoryRow[]>([]);
  const [newCategoryName, setNewCategoryName] = useState("");

  // Item Modal
  const [showItemModal, setShowItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItemRow | null>(null);
  const [categoryId, setCategoryId] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [discountPrice, setDiscountPrice] = useState("");
  const [image, setImage] = useState("");
  const [prepTime, setPrepTime] = useState("15");

  const loadMenu = async () => {
    const res = await fetch("/api/restaurant/menu");
    const json = await res.json();
    if (json.success) {
      setCategories(json.data);
      if (json.data.length > 0 && !categoryId) {
        setCategoryId(json.data[0].id);
      }
    }
  };

  useEffect(() => {
    loadMenu();
  }, []);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    const res = await fetch("/api/restaurant/menu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "CATEGORY", name: newCategoryName }),
    });
    if (res.ok) {
      toast.success("Category created");
      setNewCategoryName("");
      loadMenu();
    }
  };

  const openAddItem = (catId: string) => {
    setEditingItem(null);
    setCategoryId(catId);
    setName("");
    setDescription("");
    setPrice("");
    setDiscountPrice("");
    setImage("");
    setPrepTime("15");
    setShowItemModal(true);
  };

  const openEditItem = (item: MenuItemRow) => {
    setEditingItem(item);
    setCategoryId(item.categoryId);
    setName(item.name);
    setDescription(item.description || "");
    setPrice(String(item.price));
    setDiscountPrice(item.discountPrice ? String(item.discountPrice) : "");
    setImage(item.image || "");
    setPrepTime(String(item.preparationTime));
    setShowItemModal(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingItem) {
      const res = await fetch("/api/restaurant/menu", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId: editingItem.id,
          name,
          description,
          price: Number(price),
          discountPrice: discountPrice ? Number(discountPrice) : null,
          image: image || null,
          preparationTime: Number(prepTime),
        }),
      });
      if (res.ok) {
        toast.success("Menu item updated");
        setShowItemModal(false);
        loadMenu();
      }
    } else {
      const res = await fetch("/api/restaurant/menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId,
          name,
          description,
          price: Number(price),
          discountPrice: discountPrice ? Number(discountPrice) : null,
          image: image || null,
          preparationTime: Number(prepTime),
        }),
      });
      if (res.ok) {
        toast.success("Menu item added");
        setShowItemModal(false);
        loadMenu();
      }
    }
  };

  const toggleAvailability = async (item: MenuItemRow) => {
    const res = await fetch("/api/restaurant/menu", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        itemId: item.id,
        isAvailable: !item.isAvailable,
      }),
    });
    if (res.ok) {
      toast.success(
        `${item.name} marked ${!item.isAvailable ? "available" : "unavailable"}`
      );
      loadMenu();
    }
  };

  const deleteItem = async (itemId: string) => {
    const res = await fetch(`/api/restaurant/menu?itemId=${itemId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast.success("Item deleted");
      loadMenu();
    }
  };

  return (
    <div className="space-y-6">
      {/* Add Category Bar */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add Menu Category</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAddCategory} className="flex gap-2 max-w-md">
            <Input
              placeholder="e.g. Rice Dishes, Grills, Drinks"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              required
            />
            <Button type="submit">
              <Plus className="h-4 w-4 mr-1.5" /> Add Category
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Categories & Items */}
      {categories.map((cat) => (
        <Card key={cat.id}>
          <CardHeader className="flex flex-row items-center justify-between border-b">
            <CardTitle className="text-lg">
              {cat.name} ({cat.items.length})
            </CardTitle>
            <Button size="sm" onClick={() => openAddItem(cat.id)}>
              <Plus className="h-4 w-4 mr-1.5" /> Add Item
            </Button>
          </CardHeader>
          <CardContent className="p-4 grid sm:grid-cols-2 gap-4">
            {cat.items.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border p-4 flex gap-3 justify-between items-start"
              >
                <div className="flex gap-3 min-w-0">
                  {item.image && (
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-16 w-16 rounded-lg object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-sm truncate">
                        {item.name}
                      </h4>
                      <Badge
                        variant={item.isAvailable ? "success" : "secondary"}
                        className="text-[10px]"
                      >
                        {item.isAvailable ? "In Stock" : "Paused"}
                      </Badge>
                    </div>
                    <p className="text-sm font-bold text-primary">
                      {formatCurrency(Number(item.discountPrice ?? item.price))}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={() => toggleAvailability(item)}
                  >
                    {item.isAvailable ? "Pause" : "Enable"}
                  </Button>
                  <div className="flex gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7"
                      onClick={() => openEditItem(item)}
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-destructive"
                      onClick={() => deleteItem(item.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ))}

      {/* Add/Edit Item Modal */}
      <Dialog open={showItemModal} onOpenChange={setShowItemModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingItem ? "Edit Menu Item" : "Add Menu Item"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveItem} className="space-y-3">
            <div className="space-y-1">
              <Label>Item Name</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label>Description</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label>Price (₦)</Label>
                <Input
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Sale Price</Label>
                <Input
                  type="number"
                  value={discountPrice}
                  onChange={(e) => setDiscountPrice(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Prep (min)</Label>
                <Input
                  type="number"
                  value={prepTime}
                  onChange={(e) => setPrepTime(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Image URL</Label>
              <Input
                placeholder="https://images.unsplash.com/..."
                value={image}
                onChange={(e) => setImage(e.target.value)}
              />
            </div>
            <DialogFooter className="pt-2">
              <Button type="submit">Save Item</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
