import Link from "next/link";
import { UtensilsCrossed } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t bg-muted/30 mt-16">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
                <UtensilsCrossed className="h-4 w-4" />
              </div>
              <span className="text-lg font-bold">
                Smart<span className="text-primary">Kitchen</span>
              </span>
            </Link>
            <p className="text-sm text-muted-foreground">
              Fresh meals from top local kitchens delivered to your doorstep in
              minutes.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-3">Discover</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/restaurants" className="hover:text-foreground">
                  All Restaurants
                </Link>
              </li>
              <li>
                <Link
                  href="/restaurants?cuisine=Nigerian"
                  className="hover:text-foreground"
                >
                  Nigerian Kitchens
                </Link>
              </li>
              <li>
                <Link
                  href="/restaurants?sortBy=rating"
                  className="hover:text-foreground"
                >
                  Top Rated
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-3">Partner With Us</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/register" className="hover:text-foreground">
                  Add Your Restaurant
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-foreground">
                  Become a Dispatch Rider
                </Link>
              </li>
              <li>
                <Link href="/restaurant" className="hover:text-foreground">
                  Vendor Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-3">Support</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/support" className="hover:text-foreground">
                  Help Center
                </Link>
              </li>
              <li>
                <Link href="/orders" className="hover:text-foreground">
                  Track Order
                </Link>
              </li>
              <li>
                <Link href="/profile" className="hover:text-foreground">
                  My Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t mt-8 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} Smart Kitchen. All rights reserved.</p>
          <p>Built for fast, reliable food delivery.</p>
        </div>
      </div>
    </footer>
  );
}
