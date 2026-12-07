"use client";

import {
  LayoutDashboard,
  ClipboardList,
  Utensils,
  Tag,
  Users,
  Star,
  Wallet,
  Settings,
} from "lucide-react";
import { DashboardShell, NavItem } from "@/components/layout/dashboard-shell";

const RESTAURANT_NAV: NavItem[] = [
  { href: "/restaurant", label: "Overview", icon: LayoutDashboard },
  { href: "/restaurant/orders", label: "Orders", icon: ClipboardList },
  { href: "/restaurant/menu", label: "Menu Manager", icon: Utensils },
  { href: "/restaurant/promotions", label: "Promotions", icon: Tag },
  { href: "/restaurant/staff", label: "Staff Accounts", icon: Users },
  { href: "/restaurant/reviews", label: "Ratings & Reviews", icon: Star },
  { href: "/restaurant/earnings", label: "Earnings & Payouts", icon: Wallet },
  { href: "/restaurant/settings", label: "Kitchen & KYC", icon: Settings },
];

export default function RestaurantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DashboardShell
      title="Restaurant Portal"
      subtitle="Manage incoming orders, menus, staff, and earnings"
      navItems={RESTAURANT_NAV}
    >
      {children}
    </DashboardShell>
  );
}
