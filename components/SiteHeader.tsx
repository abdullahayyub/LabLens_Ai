import Link from "next/link";
import { Microscope, ShieldCheck } from "lucide-react";

/**
 * Public top navigation header.
 * Auth-aware navigation links (Dashboard, Upload, History, Sign In/Out)
 * will be wired in Phase 2 when authentication is added.
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs no-print">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-slate-900 hover:opacity-90 transition-opacity"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-700 text-white shadow-xs">
            <Microscope className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-bold tracking-tight">
            LabLens <span className="text-teal-700">AI</span>
          </span>
        </Link>

        <nav aria-label="Primary navigation" className="flex items-center gap-2 sm:gap-4">
          <Link
            href="/#how-it-works"
            className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            How it works
          </Link>
          <Link
            href="/privacy"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <ShieldCheck className="h-4 w-4 text-teal-700" aria-hidden="true" />
            Privacy
          </Link>
        </nav>
      </div>
    </header>
  );
}
