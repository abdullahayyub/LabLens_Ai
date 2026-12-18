import { describe, expect, it } from "vitest";
import { resolveTestKey, normalizeUnit, unitsMatch } from "@/lib/testAliases";

describe("lib/testAliases — canonical test keys & unit matching", () => {
  it("maps hemoglobin spelling and abbreviation variants to one canonical key", () => {
    expect(resolveTestKey("Hb")).toBe("hemoglobin");
    expect(resolveTestKey("Haemoglobin")).toBe("hemoglobin");
    expect(resolveTestKey("Hemoglobin")).toBe("hemoglobin");
    expect(resolveTestKey("Hemoglobin (Automated)")).toBe("hemoglobin");
  });

  it("maps common Pakistani lab aliases across panels", () => {
    expect(resolveTestKey("TLC")).toBe("wbc");
    expect(resolveTestKey("Total Leukocyte Count")).toBe("wbc");
    expect(resolveTestKey("SGPT")).toBe("alt_sgpt");
    expect(resolveTestKey("ALT (SGPT)")).toBe("alt_sgpt");
    expect(resolveTestKey("FBS")).toBe("fasting_glucose");
    expect(resolveTestKey("Glycated Hemoglobin")).toBe("hba1c");
    expect(resolveTestKey("25-OH Vitamin D")).toBe("vitamin_d");
    expect(resolveTestKey("S. Creatinine")).toBe("creatinine");
    expect(resolveTestKey("Serum TSH")).toBe("tsh");
  });

  it("creates a clean deterministic snake_case slug for unlisted tests", () => {
    expect(resolveTestKey("Serum Magnesium")).toBe("serum_magnesium");
    expect(resolveTestKey("D-Dimer (Quantitative)")).toBe("d_dimer_quantitative");
  });

  it("normalizes equivalent unit spellings and detects genuine unit mismatches", () => {
    expect(normalizeUnit("gm/dl")).toBe("g/dL");
    expect(normalizeUnit("G/DL")).toBe("g/dL");
    expect(normalizeUnit("iu/l")).toBe("U/L");

    expect(unitsMatch("gm/dl", "g/dL")).toBe(true);
    expect(unitsMatch("mg/dl", "mg/dL")).toBe(true);
    expect(unitsMatch("mg/dL", "mmol/L")).toBe(false);
    expect(unitsMatch("ng/mL", "nmol/L")).toBe(false);
  });
});
