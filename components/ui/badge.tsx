import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Semantic badge variants designed for lab result flags.
 * Uses calm clinical colors: emerald (normal), amber (high), sky (low).
 * Red is reserved ONLY for the rule-based critical banner.
 */
const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold border",
  {
    variants: {
      variant: {
        default: "border-teal-200 bg-teal-50 text-teal-800",
        normal: "border-emerald-200 bg-emerald-50 text-emerald-800",
        high: "border-amber-300 bg-amber-50 text-amber-900",
        low: "border-sky-200 bg-sky-50 text-sky-900",
        neutral: "border-slate-200 bg-slate-100 text-slate-700",
        critical: "border-rose-300 bg-rose-50 text-rose-800",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
