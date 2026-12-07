import { z } from "zod";

// Auth validation schemas
export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const registerSchema = z.object({
  firstName: z.string().min(2, "First name must be at least 2 characters"),
  lastName: z.string().min(2, "Last name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  phone: z.string().min(10, "Invalid phone number").optional(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
  role: z.enum(["CUSTOMER", "RESTAURANT", "RIDER"]).default("CUSTOMER"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

export const forgotPasswordSchema = z.object({
  email: z.string().email("Invalid email address"),
});

export const resetPasswordSchema = z.object({
  token: z.string(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

// Profile validation
export const profileSchema = z.object({
  firstName: z.string().min(2).optional(),
  lastName: z.string().min(2).optional(),
  phone: z.string().min(10).optional(),
  avatar: z.string().url().optional(),
});

// Address validation
export const addressSchema = z.object({
  label: z.string().min(1, "Label is required"),
  address: z.string().min(5, "Address is required"),
  city: z.string().min(2, "City is required"),
  state: z.string().min(2, "State is required"),
  latitude: z.number(),
  longitude: z.number(),
  isDefault: z.boolean().default(false),
});

// Restaurant validation
export const restaurantSchema = z.object({
  name: z.string().min(2, "Restaurant name is required"),
  description: z.string().optional(),
  address: z.string().min(5, "Address is required"),
  city: z.string().min(2, "City is required"),
  state: z.string().min(2, "State is required"),
  phone: z.string().min(10, "Phone is required"),
  email: z.string().email("Invalid email"),
  cuisine: z.array(z.string()).min(1, "Select at least one cuisine type"),
  deliveryRadius: z.number().min(1).max(50).default(15),
  minimumOrder: z.number().min(0).default(0),
});

// Menu item validation
export const menuItemSchema = z.object({
  name: z.string().min(2, "Item name is required"),
  description: z.string().optional(),
  price: z.number().min(0, "Price must be positive"),
  discountPrice: z.number().min(0).optional(),
  categoryId: z.string(),
  preparationTime: z.number().min(1).default(15),
  isAvailable: z.boolean().default(true),
});

// Order validation
export const orderSchema = z.object({
  restaurantId: z.string(),
  items: z.array(z.object({
    menuItemId: z.string(),
    quantity: z.number().min(1),
    options: z.record(z.string(), z.array(z.string())).optional(),
    specialInstructions: z.string().optional(),
  })).min(1, "Order must have at least one item"),
  deliveryAddressId: z.string(),
  paymentMethod: z.enum(["PAYSTACK", "FLUTTERWAVE", "STRIPE", "WALLET", "CASH"]),
  specialInstructions: z.string().optional(),
  couponCode: z.string().optional(),
});

// Review validation
export const reviewSchema = z.object({
  rating: z.number().min(1).max(5),
  comment: z.string().optional(),
});

// Search/filter validation
export const searchSchema = z.object({
  query: z.string().optional(),
  cuisine: z.string().optional(),
  minPrice: z.number().optional(),
  maxPrice: z.number().optional(),
  minRating: z.number().min(0).max(5).optional(),
  maxDeliveryTime: z.number().optional(),
  sortBy: z.enum(["rating", "deliveryTime", "distance", "price"]).optional(),
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(20),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type AddressInput = z.infer<typeof addressSchema>;
export type RestaurantInput = z.infer<typeof restaurantSchema>;
export type MenuItemInput = z.infer<typeof menuItemSchema>;
export type OrderInput = z.infer<typeof orderSchema>;
export type ReviewInput = z.infer<typeof reviewSchema>;
export type SearchInput = z.infer<typeof searchSchema>;
