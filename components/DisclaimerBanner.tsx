import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Mandatory safety disclaimer displayed on the landing page, upload page,
 * and every result page. Uses calm, readable contrast (not alarming red).
 */
export function DisclaimerBanner({ className }: { className?: string }) {
  return (
    <div
      role="note"
      aria-label="Educational disclaimer"
      className={cn(
        "flex items-start gap-3 rounded-xl border border-teal-200 bg-teal-50/80 px-4 py-3 text-sm text-teal-950",
        className
      )}
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
      <p className="leading-relaxed">
        <strong className="font-semibold">Educational tool only:</strong> This tool
        explains lab values in general terms. It does not diagnose, treat, or
        replace your doctor.
      </p>
    </div>
  );
}
