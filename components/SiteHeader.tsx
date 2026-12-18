"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  History,
  LayoutDashboard,
  LineChart,
  LogOut,
  Microscope,
  Settings,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn } from "@/lib/utils";

/**
 * Auth-aware top navigation header.
 * Shows public links when logged out, and protected app links + Sign Out when logged in.
 * Responsive at 360px mobile screens.
 */
export function SiteHeader() {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const isLoggedIn = status === "authenticated" && Boolean(session?.user);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs no-print">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-4 sm:px-6">
        <Link
          href={isLoggedIn ? "/dashboard" : "/"}
          className="flex items-center gap-2 text-slate-900 hover:opacity-90 transition-opacity shrink-0"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-700 text-white shadow-xs">
            <Microscope className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-base font-bold tracking-tight sm:text-lg">
            LabLens <span className="text-teal-700">AI</span>
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-1.5 sm:gap-2"
        >
          {isLoggedIn ? (
            <>
              <Link
                href="/dashboard"
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                  pathname === "/dashboard"
                    ? "bg-teal-50 text-teal-800"
                    : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                <span>Dashboard</span>
              </Link>
              <Link
                href="/upload"
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                  pathname === "/upload"
                    ? "bg-teal-50 text-teal-800"
                    : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Upload</span>
              </Link>
              <Link
                href="/history"
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                  pathname === "/history" || pathname.startsWith("/reports/")
                    ? "bg-teal-50 text-teal-800"
                    : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <History className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">History</span>
              </Link>
              <Link
                href="/charts"
                aria-label="Charts"
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                  pathname === "/charts"
                    ? "bg-teal-50 text-teal-800"
                    : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <LineChart className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Charts</span>
              </Link>
              <Link
                href="/settings"
                aria-label="Settings"
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                  pathname === "/settings"
                    ? "bg-teal-50 text-teal-800"
                    : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <Settings className="h-4 w-4" aria-hidden="true" />
                <span className="hidden md:inline">Settings</span>
              </Link>
              <ThemeToggle />
              <Button
                variant="outline"
                size="sm"
                onClick={() => signOut({ callbackUrl: "/" })}
                className="ml-1"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Sign Out</span>
              </Button>
            </>
          ) : (
            <>
              <Link
                href="/privacy"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              >
                <ShieldCheck className="h-4 w-4 text-teal-700" aria-hidden="true" />
                Privacy
              </Link>
              <ThemeToggle />
              <Link
                href="/login"
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className={buttonVariants({ variant: "default", size: "sm" })}
              >
                Get Started
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
