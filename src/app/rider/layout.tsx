"use client";

import { Bike, History, Wallet, Settings } from "lucide-react";
import { DashboardShell, NavItem } from "@/components/layout/dashboard-shell";

const RIDER_NAV: NavItem[] = [
  { href: "/rider", label: "Active Jobs", icon: Bike },
  { href: "/rider/history", label: "Delivery History", icon: History },
  { href: "/rider/wallet", label: "Wallet & Earnings", icon: Wallet },
  { href: "/rider/settings", label: "Vehicle & KYC", icon: Settings },
];

export default function RiderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DashboardShell
      title="Rider App"
      subtitle="Accept delivery jobs, navigate routes, and track earnings"
      navItems={RIDER_NAV}
    >
      {children}
    </DashboardShell>
  );
}
