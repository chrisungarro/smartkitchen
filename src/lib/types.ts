// =============================================
// Smart Kitchen - Type Definitions
// =============================================

export type UserRole = "CUSTOMER" | "RESTAURANT" | "RIDER" | "ADMIN" | "SUPER_ADMIN";

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PREPARING"
  | "READY_FOR_PICKUP"
  | "PICKED_UP"
  | "IN_TRANSIT"
  | "DELIVERED"
  | "CANCELLED"
  | "REFUNDED";

export type DispatchStatus =
  | "SEARCHING"
  | "OFFERED"
  | "ACCEPTED"
  | "REJECTED"
  | "TIMED_OUT"
  | "PICKED_UP"
  | "DELIVERED"
  | "CANCELLED";

export type PaymentMethod = "PAYSTACK" | "FLUTTERWAVE" | "STRIPE" | "WALLET" | "CASH";
export type PaymentStatus = "PENDING" | "SUCCESS" | "FAILED" | "REFUNDED";

export type VerificationStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface User {
  id: string;
  email: string;
  phone?: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  role: UserRole;
  isActive: boolean;
  emailVerified?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Restaurant {
  id: string;
  userId: string;
  name: string;
  slug: string;
  description?: string;
  logo?: string;
  coverImage?: string;
  address: string;
  city: string;
  state: string;
  latitude: number;
  longitude: number;
  phone: string;
  email: string;
  cuisine: string[];
  openingHours: OpeningHours;
  deliveryRadius: number;
  minimumOrder: number;
  averageDeliveryTime: number;
  rating: number;
  totalRatings: number;
  isActive: boolean;
  isVerified: boolean;
  verificationStatus: VerificationStatus;
  commissionRate: number;
  createdAt: Date;
}

export interface OpeningHours {
  [day: string]: {
    open: string;
    close: string;
    isClosed: boolean;
  };
}

export interface MenuCategory {
  id: string;
  restaurantId: string;
  name: string;
  description?: string;
  sortOrder: number;
  isActive: boolean;
}

export interface MenuItem {
  id: string;
  categoryId: string;
  restaurantId: string;
  name: string;
  description?: string;
  price: number;
  discountPrice?: number;
  image?: string;
  isAvailable: boolean;
  preparationTime: number;
  options?: MenuItemOption[];
}

export interface MenuItemOption {
  id: string;
  name: string;
  required: boolean;
  maxSelections: number;
  choices: MenuItemChoice[];
}

export interface MenuItemChoice {
  id: string;
  name: string;
  price: number;
}

export interface CartItem {
  menuItem: MenuItem;
  quantity: number;
  selectedOptions: Record<string, string[]>;
  specialInstructions?: string;
  totalPrice: number;
}

export interface Cart {
  restaurantId: string;
  restaurantName: string;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  serviceFee: number;
  discount: number;
  total: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  restaurantId: string;
  riderId?: string;
  items: OrderItem[];
  status: OrderStatus;
  subtotal: number;
  deliveryFee: number;
  serviceFee: number;
  discount: number;
  total: number;
  deliveryAddress: Address;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  specialInstructions?: string;
  estimatedDeliveryTime?: Date;
  actualDeliveryTime?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  options: Record<string, string[]>;
  specialInstructions?: string;
}

export interface Address {
  id: string;
  userId: string;
  label: string;
  address: string;
  city: string;
  state: string;
  latitude: number;
  longitude: number;
  isDefault: boolean;
}

export interface Rider {
  id: string;
  userId: string;
  vehicleType: string;
  vehiclePlate?: string;
  isOnline: boolean;
  isAvailable: boolean;
  currentLatitude?: number;
  currentLongitude?: number;
  rating: number;
  totalDeliveries: number;
  verificationStatus: VerificationStatus;
  createdAt: Date;
}

export interface Review {
  id: string;
  userId: string;
  targetId: string;
  targetType: "RESTAURANT" | "RIDER";
  rating: number;
  comment?: string;
  response?: string;
  createdAt: Date;
}

export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  isRead: boolean;
  createdAt: Date;
}

export interface DispatchLog {
  id: string;
  orderId: string;
  riderId: string;
  status: DispatchStatus;
  offeredAt: Date;
  respondedAt?: Date;
  reason?: string;
}

export interface DashboardStats {
  totalOrders: number;
  totalRevenue: number;
  activeUsers: number;
  activeRestaurants: number;
  activeRiders: number;
  orderGrowth: number;
  revenueGrowth: number;
}

export interface ChartDataPoint {
  label: string;
  value: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
