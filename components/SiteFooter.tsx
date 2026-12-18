import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white no-print">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-6 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          <span className="font-semibold text-slate-800">LabLens AI</span> —
          Plain-language lab report explainer (Educational use only).
        </p>
        <div className="flex items-center gap-5">
          <Link href="/privacy" className="hover:text-teal-700 underline-offset-4 hover:underline">
            Privacy &amp; Data Policy
          </Link>
          <Link href="/#how-it-works" className="hover:text-teal-700 underline-offset-4 hover:underline">
            How it works
          </Link>
        </div>
      </div>
    </footer>
  );
}
