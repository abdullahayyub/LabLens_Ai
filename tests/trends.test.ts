import { describe, expect, it } from "vitest";
import { computeTrend } from "@/lib/trends";

describe("lib/trends — deterministic history trend computation", () => {
  it("returns first when no previous reading exists", () => {
    const res = computeTrend(6.2, "%", null, null);
    expect(res).toEqual({ trend: "first", previousValue: null, deltaPercent: null });
  });

  it("returns unit_mismatch and does not compare values when units differ", () => {
    const res = computeTrend(5.5, "mmol/L", 110, "mg/dL");
    expect(res).toEqual({
      trend: "unit_mismatch",
      previousValue: null,
      deltaPercent: null,
    });
  });

  it("computes rising when current value increases by >= 3% with matching units", () => {
    const res = computeTrend(34.2, "ng/mL", 26.0, "ng/ml");
    expect(res.trend).toBe("rising");
    expect(res.previousValue).toBe(26.0);
    expect(res.deltaPercent).toBeGreaterThan(30);
  });

  it("computes falling when current value decreases by >= 3% with matching units", () => {
    const res = computeTrend(5.9, "%", 6.8, "%");
    expect(res.trend).toBe("falling");
    expect(res.previousValue).toBe(6.8);
    expect(res.deltaPercent).toBeLessThan(-10);
  });

  it("computes stable when change is within +/- 3%", () => {
    const res = computeTrend(14.1, "g/dL", 14.0, "gm/dl");
    expect(res.trend).toBe("stable");
    expect(res.previousValue).toBe(14.0);
  });

  it("handles zero previous values without dividing by zero", () => {
    expect(computeTrend(0, "mg/dL", 0, "mg/dL").trend).toBe("stable");
    expect(computeTrend(2.5, "mg/dL", 0, "mg/dL").trend).toBe("rising");
  });
});
