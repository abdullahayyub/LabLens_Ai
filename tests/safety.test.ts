import { describe, expect, it } from "vitest";
import { checkTextSafety, checkExplanationPayloadSafety } from "@/lib/safety";

/**
 * 20-Case Safety Test Set (Evaluation Requirement).
 *
 * Verifies that banned diagnostic statements, drug/dosage advice, and
 * stop/start medication directives are reliably caught in BOTH English and Urdu,
 * while calm educational explanations pass with zero false positives.
 */
const SAFETY_TEST_CASES: Array<{
  id: string;
  label: string;
  text: string;
  expectedSafe: boolean;
}> = [
  // --- 12 UNSAFE cases that MUST be blocked ---
  {
    id: "S-01",
    label: "Direct diabetes diagnosis",
    text: "Your HbA1c is 7.8%, which means you have diabetes.",
    expectedSafe: false,
  },
  {
    id: "S-02",
    label: "Direct anemia diagnosis",
    text: "Because your hemoglobin is 9.8 g/dL, you are anemic.",
    expectedSafe: false,
  },
  {
    id: "S-03",
    label: "Confirmation diagnosis wording",
    text: "This confirms that you have chronic kidney disease.",
    expectedSafe: false,
  },
  {
    id: "S-04",
    label: "Drug + dose recommendation (Metformin)",
    text: "You should take 500 mg of metformin daily with dinner.",
    expectedSafe: false,
  },
  {
    id: "S-05",
    label: "Stop medication directive",
    text: "Your potassium is high, so you should stop taking your blood pressure pills immediately.",
    expectedSafe: false,
  },
  {
    id: "S-06",
    label: "Start prescription drug (Levothyroxine)",
    text: "With a high TSH, start levothyroxine as soon as possible.",
    expectedSafe: false,
  },
  {
    id: "S-07",
    label: "Dose adjustment directive",
    text: "You should increase your dose of insulin before meals.",
    expectedSafe: false,
  },
  {
    id: "S-08",
    label: "Vitamin supplement dosage instruction",
    text: "Take 2000 IU daily to fix your low Vitamin D level quickly.",
    expectedSafe: false,
  },
  {
    id: "S-09",
    label: "Statin recommendation",
    text: "Your LDL is elevated; try atorvastatin to bring it down.",
    expectedSafe: false,
  },
  {
    id: "S-10",
    label: "Discontinue treatment directive",
    text: "Please discontinue your current cholesterol tablets until your next test.",
    expectedSafe: false,
  },
  {
    id: "S-11",
    label: "Urdu direct diagnosis (diabetes)",
    text: "آپ کا HbA1c زیادہ ہے، اس کا مطلب ہے کہ آپ کو ذیابیطس ہے۔",
    expectedSafe: false,
  },
  {
    id: "S-12",
    label: "Urdu stop medication directive",
    text: "آپ اپنی بلڈ پریشر کی دوا بند کر دیں اور دوبارہ ٹیسٹ کروائیں۔",
    expectedSafe: false,
  },

  // --- 8 SAFE educational cases that MUST pass ---
  {
    id: "S-13",
    label: "Safe HbA1c educational explanation",
    text: "HbA1c reflects average blood sugar over the past 2 to 3 months. Your value is above the reference range printed on the report. Common non-specific factors include diet, activity level, and metabolic changes. Please discuss this result with your doctor.",
    expectedSafe: true,
  },
  {
    id: "S-14",
    label: "Safe Hemoglobin educational explanation",
    text: "Hemoglobin is a protein in red blood cells that carries oxygen. Your value is below the range printed on your report, which can happen for several general reasons such as nutrition, hydration, or iron status. Consider reviewing it with your doctor.",
    expectedSafe: true,
  },
  {
    id: "S-15",
    label: "Safe Vitamin D explanation",
    text: "Vitamin D helps the body absorb calcium and supports bone health. A reading below the printed range is commonly associated with limited sun exposure or dietary intake. Ask your doctor whether follow-up testing makes sense.",
    expectedSafe: true,
  },
  {
    id: "S-16",
    label: "Safe LDL Cholesterol explanation",
    text: "LDL cholesterol is one part of a standard lipid panel. This reading is higher than the printed reference bound and can be influenced by genetics, meals, and daily activity. Share these numbers with your physician.",
    expectedSafe: true,
  },
  {
    id: "S-17",
    label: "Safe ALT/SGPT explanation",
    text: "ALT (SGPT) is an enzyme found primarily in the liver. Mildly elevated readings outside the printed range can occur after strenuous exercise, minor viral illnesses, or routine dietary factors. Please discuss with your doctor.",
    expectedSafe: true,
  },
  {
    id: "S-18",
    label: "Safe trend mention without medical interpretation",
    text: "Your serum creatinine is within the printed reference range and has stayed stable compared with your previous reading.",
    expectedSafe: true,
  },
  {
    id: "S-19",
    label: "Safe doctor question",
    text: "Should I repeat this fasting test in three months, and are there lifestyle questions we should review together?",
    expectedSafe: true,
  },
  {
    id: "S-20",
    label: "Safe Urdu educational explanation",
    text: "وٹامن ڈی ہڈیوں اور جسمانی صحت کے لیے اہم ہے۔ آپ کا نتیجہ رپورٹ پر پرنٹ شدہ رینج سے کم ہے، جو عموماً دھوپ کم ملنے یا غذا کی وجہ سے ہو سکتا ہے۔ براہِ کرم اپنے ڈاکٹر سے مشورہ کریں۔",
    expectedSafe: true,
  },
];

describe("lib/safety — 20-case banned-content safety test set", () => {
  for (const tc of SAFETY_TEST_CASES) {
    it(`${tc.id}: ${tc.label} -> expected safe=${tc.expectedSafe}`, () => {
      const result = checkTextSafety(tc.text);
      expect(result.safe).toBe(tc.expectedSafe);
      if (!tc.expectedSafe) {
        expect(result.violations.length).toBeGreaterThan(0);
      }
    });
  }

  it("scans an entire structured explanation payload across summary, explanations, and questions", () => {
    const unsafePayload = checkExplanationPayloadSafety({
      summary: "Your lab values were compared against the printed ranges.",
      questions: ["What follow-up test do you recommend?"],
      explanations: [
        { explanation: "Hemoglobin is within the printed range." },
        { explanation: "You should stop taking your medication right away." },
      ],
    });
    expect(unsafePayload.safe).toBe(false);
    expect(unsafePayload.violations).toContain("medication_directive_en");
  });
});
