import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";

/**
 * Next.js 16 Proxy (formerly middleware.ts).
 * Protects private application routes (/dashboard, /upload, /history, /reports,
 * /charts, /settings) and redirects unauthenticated visitors to /login.
 *
 * Note: Every API route STILL performs its own server-side `getCurrentUser()`
 * and ownership checks — proxy is a fast UX guard, not the only security layer.
 */
export const proxy = NextAuth(authConfig).auth;

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/upload/:path*",
    "/history/:path*",
    "/reports/:path*",
    "/charts/:path*",
    "/settings/:path*",
    "/login",
    "/register",
  ],
};
