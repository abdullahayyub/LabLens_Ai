"use client";

import { SessionProvider } from "next-auth/react";

/**
 * Client-side Auth.js session wrapper so interactive navigation and settings
 * components can read the current session and trigger signOut cleanly.
 */
export function AuthSessionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return <SessionProvider>{children}</SessionProvider>;
}
