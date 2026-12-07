"use client";

import {
  LayoutDashboard,
  Users,
  ClipboardList,
  DollarSign,
  FileText,
  Activity,
  Settings,
  Radio,
} from "lucide-react";
import { DashboardShell, NavItem } from "@/components/layout/dashboard-shell";

const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Analytics Overview", icon: LayoutDashboard },
  { href: "/admin/dispatch", label: "Live Dispatch", icon: Radio },
  { href: "/admin/users", label: "Users & KYC", icon: Users },
  { href: "/admin/orders", label: "Orders & Disputes", icon: ClipboardList },
  { href: "/admin/finance", label: "Finance & Payouts", icon: DollarSign },
  { href: "/admin/content", label: "Content & Promos", icon: FileText },
  { href: "/admin/monitoring", label: "System & Logs", icon: Activity },
  { href: "/admin/settings", label: "Platform Settings", icon: Settings },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DashboardShell
      title="Super Admin"
      subtitle="Marketplace operations, dispatch, finance, and system health"
      navItems={ADMIN_NAV}
    >
      {children}
    </DashboardShell>
  );
}
