// =============================================
// Smart Kitchen - Application Constants
// =============================================

export const APP_NAME = "Smart Kitchen";
export const APP_DESCRIPTION = "Order delicious food from the best restaurants near you";
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

// Brand Colors
export const COLORS = {
  primary: "#FF6B00",
  secondary: "#FFB45C",
  dark: "#1A1A1A",
  light: "#F8F9FA",
  success: "#22C55E",
  warning: "#F59E0B",
  destructive: "#EF4444",
} as const;

// Order Statuses
export const ORDER_STATUS = {
  PENDING: "PENDING",
  CONFIRMED: "CONFIRMED",
  PREPARING: "PREPARING",
  READY_FOR_PICKUP: "READY_FOR_PICKUP",
  PICKED_UP: "PICKED_UP",
  IN_TRANSIT: "IN_TRANSIT",
  DELIVERED: "DELIVERED",
  CANCELLED: "CANCELLED",
  REFUNDED: "REFUNDED",
} as const;

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PREPARING: "Preparing",
  READY_FOR_PICKUP: "Ready for Pickup",
  PICKED_UP: "Picked Up",
  IN_TRANSIT: "On the way",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

// User Roles
export const USER_ROLES = {
  CUSTOMER: "CUSTOMER",
  RESTAURANT: "RESTAURANT",
  RIDER: "RIDER",
  ADMIN: "ADMIN",
  SUPER_ADMIN: "SUPER_ADMIN",
} as const;

// Dispatch Status
export const DISPATCH_STATUS = {
  SEARCHING: "SEARCHING",
  OFFERED: "OFFERED",
  ACCEPTED: "ACCEPTED",
  REJECTED: "REJECTED",
  TIMED_OUT: "TIMED_OUT",
  PICKED_UP: "PICKED_UP",
  DELIVERED: "DELIVERED",
  CANCELLED: "CANCELLED",
} as const;

// Payment Methods
export const PAYMENT_METHODS = {
  PAYSTACK: "PAYSTACK",
  FLUTTERWAVE: "FLUTTERWAVE",
  STRIPE: "STRIPE",
  WALLET: "WALLET",
  CASH: "CASH",
} as const;

// Notification Types
export const NOTIFICATION_TYPES = {
  ORDER_PLACED: "ORDER_PLACED",
  ORDER_CONFIRMED: "ORDER_CONFIRMED",
  ORDER_PREPARING: "ORDER_PREPARING",
  ORDER_READY: "ORDER_READY",
  RIDER_ASSIGNED: "RIDER_ASSIGNED",
  RIDER_ARRIVING: "RIDER_ARRIVING",
  ORDER_DELIVERED: "ORDER_DELIVERED",
  ORDER_CANCELLED: "ORDER_CANCELLED",
  REFUND_APPROVED: "REFUND_APPROVED",
  PROMOTION: "PROMOTION",
  SYSTEM: "SYSTEM",
} as const;

// Cuisine Types
export const CUISINES = [
  "Nigerian",
  "Chinese",
  "Italian",
  "Indian",
  "Mexican",
  "Japanese",
  "Thai",
  "American",
  "Mediterranean",
  "Continental",
  "Fast Food",
  "Seafood",
  "Vegetarian",
  "Vegan",
  "Desserts",
  "Drinks",
] as const;

// Rider assignment timeout (in seconds)
export const RIDER_ACCEPT_TIMEOUT = 60;

// Delivery radius in km
export const DEFAULT_DELIVERY_RADIUS = 15;

// Commission rate (percentage)
export const DEFAULT_COMMISSION_RATE = 15;

// Pagination defaults
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

// File upload limits
export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
export const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
];
