import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const path = req.nextUrl.pathname;

    if (!token) {
      return NextResponse.redirect(new URL("/login", req.url));
    }

    if (token.isSuspended) {
      return NextResponse.redirect(new URL("/login?error=suspended", req.url));
    }

    // Role-based route protection
    if (path.startsWith("/admin")) {
      if (token.role !== "ADMIN" && token.role !== "SUPER_ADMIN") {
        return NextResponse.redirect(new URL("/", req.url));
      }
    }

    if (path.startsWith("/restaurant")) {
      if (
        token.role !== "RESTAURANT" &&
        token.role !== "ADMIN" &&
        token.role !== "SUPER_ADMIN"
      ) {
        return NextResponse.redirect(new URL("/", req.url));
      }
    }

    if (path.startsWith("/rider")) {
      if (
        token.role !== "RIDER" &&
        token.role !== "ADMIN" &&
        token.role !== "SUPER_ADMIN"
      ) {
        return NextResponse.redirect(new URL("/", req.url));
      }
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
  }
);

export const config = {
  matcher: [
    "/admin/:path*",
    "/restaurant/:path*",
    "/rider/:path*",
    "/profile/:path*",
    "/orders/:path*",
    "/checkout/:path*",
  ],
};
