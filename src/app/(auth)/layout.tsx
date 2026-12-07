import Link from "next/link";
import { UtensilsCrossed } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-gradient-to-br from-orange-50 via-background to-amber-50/40 dark:from-neutral-950 dark:via-background dark:to-neutral-900 p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-white shadow-md shadow-primary/25 transition-transform group-hover:scale-105">
              <UtensilsCrossed className="h-6 w-6" />
            </div>
            <span className="text-2xl font-bold tracking-tight">
              Smart<span className="text-primary">Kitchen</span>
            </span>
          </Link>
        </div>
        {children}
      </div>
    </div>
  );
}
