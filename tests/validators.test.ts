import { describe, expect, it } from "vitest";
import {
  coerceOptionalNumber,
  parseAndVerifyExtraction,
  aiExplanationResponseSchema,
  registerSchema,
} from "@/lib/validators";

describe("lib/validators — Zod schemas & extraction verification", () => {
  it("coerces valid numeric strings including comma-formatted numbers", () => {
    expect(coerceOptionalNumber("13.5")).toBe(13.5);
    expect(coerceOptionalNumber("1,250")).toBe(1250);
    expect(coerceOptionalNumber(42)).toBe(42);
    expect(coerceOptionalNumber("")).toBeNull();
    expect(coerceOptionalNumber("Negative")).toBeNull();
    expect(coerceOptionalNumber(null)).toBeNull();
  });

  it("drops rows without a numeric value during extraction verification", () => {
    const verified = parseAndVerifyExtraction({
      reportDate: "2026-10-05",
      labName: "Sample Diagnostics",
      tests: [
        {
          name: "Hb",
          value: "14.2",
          unit: "g/dL",
          refLow: "13.0",
          refHigh: "17.0",
          rawRangeText: "13.0 - 17.0",
        },
        {
          name: "Urine Protein",
          value: "Negative",
          unit: "",
          refLow: null,
          refHigh: null,
          rawRangeText: "Negative",
        },
        {
          name: "Platelets",
          value: "245,000",
          unit: "/cmm",
          refLow: "150,000",
          refHigh: "450,000",
          rawRangeText: "150,000 - 450,000",
        },
      ],
    });

    expect(verified.tests).toHaveLength(2);
    expect(verified.droppedCount).toBe(1);
    expect(verified.tests[0].value).toBe(14.2);
    expect(verified.tests[1].value).toBe(245000);
    expect(verified.tests[1].refLow).toBe(150000);
  });

  it("handles null unit, null rawRangeText, null printedCritical, and long range strings cleanly", () => {
    const verified = parseAndVerifyExtraction({
      reportDate: null,
      labName: null,
      tests: [
        {
          name: "Vitamin D (25-OH)",
          value: "24.5",
          unit: null,
          refLow: 30,
          refHigh: 100,
          rawRangeText:
            "Deficiency: <20, Insufficiency: 20-29, Sufficiency: 30-100 ng/mL (Adult Reference Range)",
          printedCritical: null,
        },
      ],
    });

    expect(verified.tests).toHaveLength(1);
    expect(verified.tests[0].unit).toBe("");
    expect(verified.tests[0].printedCritical).toBe(false);
    expect(verified.tests[0].rawRangeText.length).toBeLessThanOrEqual(80);
  });

  it("rejects AI explanation payloads with fewer than 5 or more than 8 doctor questions", () => {
    const tooFew = aiExplanationResponseSchema.safeParse({
      summary: "Summary text with enough characters to pass.",
      explanations: [],
      questions: ["Question 1?", "Question 2?"],
    });
    expect(tooFew.success).toBe(false);

    const valid = aiExplanationResponseSchema.safeParse({
      summary: "Summary text with enough characters to pass.",
      explanations: [
        {
          testKey: "hba1c",
          explanation: "HbA1c reflects average blood sugar over recent months.",
        },
      ],
      questions: [
        "Question one for doctor?",
        "Question two for doctor?",
        "Question three for doctor?",
        "Question four for doctor?",
        "Question five for doctor?",
      ],
    });
    expect(valid.success).toBe(true);
  });

  it("enforces registration password minimum length and email normalization", () => {
    const bad = registerSchema.safeParse({
      name: "Ali",
      email: "not-an-email",
      password: "123",
    });
    expect(bad.success).toBe(false);

    const good = registerSchema.safeParse({
      name: "  Ali Raza  ",
      email: "  ALI@Example.com ",
      password: "StrongPassword123",
    });
    expect(good.success).toBe(true);
    if (good.success) {
      expect(good.data.name).toBe("Ali Raza");
      expect(good.data.email).toBe("ali@example.com");
      expect(good.data.language).toBe("en");
    }
  });
});
