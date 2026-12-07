"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartMenuItem {
  id: string;
  name: string;
  price: number;
  discountPrice?: number | null;
  image?: string | null;
  restaurantId: string;
  restaurantName: string;
}

export interface CartItemEntry {
  key: string; // unique key combining itemId + serialized options
  menuItem: CartMenuItem;
  quantity: number;
  selectedOptions: Record<string, string[]>;
  optionsPrice: number;
  specialInstructions?: string;
}

interface CartState {
  restaurantId: string | null;
  restaurantName: string | null;
  items: CartItemEntry[];
  isOpen: boolean;
  setOpen: (open: boolean) => void;
  addItem: (
    item: CartMenuItem,
    quantity?: number,
    selectedOptions?: Record<string, string[]>,
    optionsPrice?: number,
    specialInstructions?: string
  ) => { conflict: boolean };
  replaceCartAndAdd: (
    item: CartMenuItem,
    quantity?: number,
    selectedOptions?: Record<string, string[]>,
    optionsPrice?: number,
    specialInstructions?: string
  ) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  getSubtotal: () => number;
  getItemCount: () => number;
}

function buildItemKey(
  itemId: string,
  options: Record<string, string[]> = {}
): string {
  const sorted = Object.keys(options)
    .sort()
    .map((k) => `${k}:${[...options[k]].sort().join(",")}`)
    .join("|");
  return `${itemId}__${sorted}`;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      restaurantId: null,
      restaurantName: null,
      items: [],
      isOpen: false,

      setOpen: (open) => set({ isOpen: open }),

      addItem: (
        item,
        quantity = 1,
        selectedOptions = {},
        optionsPrice = 0,
        specialInstructions
      ) => {
        const state = get();
        if (state.restaurantId && state.restaurantId !== item.restaurantId && state.items.length > 0) {
          return { conflict: true };
        }

        const key = buildItemKey(item.id, selectedOptions);
        const existingIndex = state.items.findIndex((i) => i.key === key);

        if (existingIndex > -1) {
          const updated = [...state.items];
          updated[existingIndex] = {
            ...updated[existingIndex],
            quantity: updated[existingIndex].quantity + quantity,
            specialInstructions:
              specialInstructions || updated[existingIndex].specialInstructions,
          };
          set({ items: updated, isOpen: true });
        } else {
          set({
            restaurantId: item.restaurantId,
            restaurantName: item.restaurantName,
            items: [
              ...state.items,
              {
                key,
                menuItem: item,
                quantity,
                selectedOptions,
                optionsPrice,
                specialInstructions,
              },
            ],
            isOpen: true,
          });
        }
        return { conflict: false };
      },

      replaceCartAndAdd: (
        item,
        quantity = 1,
        selectedOptions = {},
        optionsPrice = 0,
        specialInstructions
      ) => {
        const key = buildItemKey(item.id, selectedOptions);
        set({
          restaurantId: item.restaurantId,
          restaurantName: item.restaurantName,
          items: [
            {
              key,
              menuItem: item,
              quantity,
              selectedOptions,
              optionsPrice,
              specialInstructions,
            },
          ],
          isOpen: true,
        });
      },

      updateQuantity: (key, quantity) => {
        if (quantity <= 0) {
          get().removeItem(key);
          return;
        }
        set((state) => ({
          items: state.items.map((i) =>
            i.key === key ? { ...i, quantity } : i
          ),
        }));
      },

      removeItem: (key) => {
        set((state) => {
          const nextItems = state.items.filter((i) => i.key !== key);
          return {
            items: nextItems,
            restaurantId: nextItems.length > 0 ? state.restaurantId : null,
            restaurantName: nextItems.length > 0 ? state.restaurantName : null,
          };
        });
      },

      clearCart: () =>
        set({ restaurantId: null, restaurantName: null, items: [] }),

      getSubtotal: () => {
        return get().items.reduce((sum, entry) => {
          const base =
            entry.menuItem.discountPrice ?? entry.menuItem.price;
          return sum + (base + entry.optionsPrice) * entry.quantity;
        }, 0);
      },

      getItemCount: () => {
        return get().items.reduce((sum, entry) => sum + entry.quantity, 0);
      },
    }),
    {
      name: "smart-kitchen-cart",
      partialize: (state) => ({
        restaurantId: state.restaurantId,
        restaurantName: state.restaurantName,
        items: state.items,
      }),
    }
  )
);
