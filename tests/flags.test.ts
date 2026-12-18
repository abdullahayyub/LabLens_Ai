import { describe, expect, it } from "vitest";
import {
  computeFlag,
  evaluateReportCriticality,
  CRITICAL_BANNER_TEXT,
} from "@/lib/flags";

describe("lib/flags — deterministic flagging & critical rules", () => {
  it("flags values strictly inside the printed range as normal", () => {
    const res = computeFlag(14.5, 13.0, 17.0);
    expect(res.flag).toBe("normal");
    expect(res.isCritical).toBe(false);
  });

  it("treats exact boundary values (=== refLow and === refHigh) as normal", () => {
    expect(computeFlag(13.0, 13.0, 17.0).flag).toBe("normal");
    expect(computeFlag(17.0, 13.0, 17.0).flag).toBe("normal");
  });

  it("flags values below refLow as low and above refHigh as high", () => {
    expect(computeFlag(11.5, 13.0, 17.0).flag).toBe("low");
    expect(computeFlag(18.2, 13.0, 17.0).flag).toBe("high");
  });

  it("returns no_range without flagging when both bounds are missing", () => {
    const res = computeFlag(42, null, null);
    expect(res.flag).toBe("no_range");
    expect(res.isCritical).toBe(false);
  });

  it("supports one-sided upper-bound ranges (e.g. LDL < 130)", () => {
    expect(computeFlag(110, null, 130).flag).toBe("normal");
    expect(computeFlag(130, null, 130).flag).toBe("normal");
    expect(computeFlag(155, null, 130).flag).toBe("high");
  });

  it("supports one-sided lower-bound ranges (e.g. HDL > 40)", () => {
    expect(computeFlag(50, 40, null).flag).toBe("normal");
    expect(computeFlag(32, 40, null).flag).toBe("low");
  });

  it("marks values more than 50% above refHigh as critical", () => {
    // 50% above 100 is 150 (not strictly > 50%); 151 is > 50%
    expect(computeFlag(150, 50, 100).isCritical).toBe(false);
    const crit = computeFlag(151, 50, 100);
    expect(crit.flag).toBe("high");
    expect(crit.isCritical).toBe(true);
    expect(crit.criticalReason).toContain("50%");
  });

  it("marks values more than 50% below refLow as critical", () => {
    // 50% below 12 is 6; 5.9 is strictly > 50% below
    expect(computeFlag(6.0, 12.0, 16.0).isCritical).toBe(false);
    const crit = computeFlag(5.9, 12.0, 16.0);
    expect(crit.flag).toBe("low");
    expect(crit.isCritical).toBe(true);
  });

  it("honors a lab-printed critical marker even when no range is printed", () => {
    const res = computeFlag(420, null, null, true);
    expect(res.flag).toBe("no_range");
    expect(res.isCritical).toBe(true);
    expect(res.criticalReason).toContain("critical marker");
  });

  it("handles accidentally inverted bounds safely", () => {
    const res = computeFlag(14, 17, 13);
    expect(res.flag).toBe("normal");
  });

  it("returns the fixed rule-based banner text when any row is critical", () => {
    const summary = evaluateReportCriticality([
      { displayName: "Hemoglobin", isCritical: false },
      {
        displayName: "Potassium",
        isCritical: true,
        criticalReason: "Value (7.8) is more than 50% above the printed upper bound (5.1)",
      },
    ]);

    expect(summary.criticalBanner).toBe(true);
    expect(summary.bannerText).toBe(CRITICAL_BANNER_TEXT);
    expect(summary.criticalReasons).toHaveLength(1);
  });

  it("returns criticalBanner=false when no rows are critical", () => {
    const summary = evaluateReportCriticality([
      { displayName: "Hemoglobin", isCritical: false },
    ]);
    expect(summary.criticalBanner).toBe(false);
    expect(summary.bannerText).toBeNull();
  });
});
