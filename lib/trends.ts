import { unitsMatch } from "@/lib/testAliases";

/**
 * Deterministic history trend calculation.
 *
 * Computes rising / falling / stable strictly in code ONLY when an earlier
 * reading exists for the same person and test with a matching unit.
 * The LLM may mention this trend neutrally, but never computes or diagnoses from it.
 */

export type TrendDirection =
  | "rising"
  | "falling"
  | "stable"
  | "first"
  | "unit_mismatch";

export interface TrendResult {
  trend: TrendDirection;
  previousValue: number | null;
  deltaPercent: number | null;
}

// Changes smaller than 3% are treated as "stable" to avoid noisy arrows
const STABLE_THRESHOLD = 0.03;

export function computeTrend(
  currentValue: number,
  currentUnit: string,
  previousValue: number | null | undefined,
  previousUnit: string | null | undefined
): TrendResult {
  if (previousValue === null || previousValue === undefined || !Number.isFinite(previousValue)) {
    return { trend: "first", previousValue: null, deltaPercent: null };
  }

  // Never compare values printed in different units (e.g. mg/dL vs mmol/L)
  if (!unitsMatch(currentUnit, previousUnit)) {
    return { trend: "unit_mismatch", previousValue: null, deltaPercent: null };
  }

  if (previousValue === 0) {
    if (currentValue === 0) {
      return { trend: "stable", previousValue: 0, deltaPercent: 0 };
    }
    return {
      trend: currentValue > 0 ? "rising" : "falling",
      previousValue: 0,
      deltaPercent: null,
    };
  }

  const ratio = (currentValue - previousValue) / Math.abs(previousValue);
  const deltaPercent = Math.round(ratio * 1000) / 10; // 1 decimal place

  if (Math.abs(ratio) < STABLE_THRESHOLD) {
    return { trend: "stable", previousValue, deltaPercent };
  }

  return {
    trend: ratio > 0 ? "rising" : "falling",
    previousValue,
    deltaPercent,
  };
}
