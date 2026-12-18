import type { NextAuthConfig } from "next-auth";

/**
 * Edge-compatible Auth.js v5 base configuration.
 *
 * Kept separate from Mongoose/bcryptjs so `proxy.ts` (Next.js 16 middleware)
 * stays lightweight and fast on Vercel.
 */
export const PROTECTED_PREFIXES = [
  "/dashboard",
  "/upload",
  "/history",
  "/reports",
  "/charts",
  "/settings",
];

export const authConfig = {
  // Required for Vercel production & preview URLs
  trustHost: true,
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7 days — sessions survive page refresh
  },
  pages: {
    signIn: "/login",
  },
  providers: [],
  callbacks: {
    // Runs inside Next.js proxy.ts on matched routes
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = Boolean(auth?.user);
      const pathname = nextUrl.pathname;

      const isProtected = PROTECTED_PREFIXES.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
      );

      if (isProtected && !isLoggedIn) {
        return false; // Redirects to /login with callbackUrl
      }

      // Redirect already-logged-in users away from login/register pages
      if (isLoggedIn && (pathname === "/login" || pathname === "/register")) {
        return Response.redirect(new URL("/dashboard", nextUrl));
      }

      return true;
    },
    jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.language = (user as { language?: "en" | "ur" }).language ?? "en";
      }
      // Allow client session updates when user changes name or language in Settings
      if (trigger === "update" && session) {
        if (typeof session.name === "string") token.name = session.name;
        if (session.language === "en" || session.language === "ur") {
          token.language = session.language;
        }
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.id ?? "");
        (session.user as { language?: "en" | "ur" }).language =
          token.language === "ur" ? "ur" : "en";
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
