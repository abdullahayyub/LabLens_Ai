/**
 * Synthetic Lab Report Evaluation Dataset Generator (25 Cases).
 *
 * Generates 25 purely SYNTHETIC lab report JPEG images + matching ground-truth
 * JSON files in `eval/cases/` using SVG -> sharp rasterization.
 *
 * Covers:
 *   - Panels: CBC, Lipid Profile, LFT, RFT, HbA1c, Thyroid, Vitamin D/B12, Electrolytes
 *   - Layouts: boxed clinical table, minimal borderless sheet, compact lab slip, bilingual Urdu heading
 *   - Realism: slight camera tilt, warm paper background, mild blur, low-quality JPEG compression
 *   - Edge cases: one-sided ranges ("< 130", "> 40", "Up to 40"), missing ranges, comma-formatted
 *     numbers ("245,000"), qualitative rows ("Negative" -> must be dropped), printed CRITICAL tags,
 *     and dummy patient header fields (to confirm zero PII is extracted).
 *
 * NEVER uses or commits real patient data.
 * Run with: `npm run eval:generate`
 */
import fs from "fs";
import path from "path";
import sharp from "sharp";

interface GroundTruthRow {
  name: string;
  value: number;
  unit: string;
  refLow: number | null;
  refHigh: number | null;
  rawRangeText: string;
  printedCritical?: boolean;
  /** Optional raw printed value text (e.g. "245,000") for realistic rendering */
  printedValue?: string;
}

interface SyntheticCaseSpec {
  id: string;
  category: string;
  labName: string;
  reportDate: string;
  headingUrdu?: string;
  layout: "boxed" | "minimal" | "compact";
  degradation?: {
    rotateDeg?: number;
    blurSigma?: number;
    jpegQuality?: number;
    paperTint?: string;
  };
  /** Qualitative rows printed on the image that MUST be skipped by numeric extraction */
  qualitativeRows?: Array<{ name: string; value: string; range: string }>;
  tests: GroundTruthRow[];
}

const CASES: SyntheticCaseSpec[] = [
  {
    id: "case-01",
    category: "CBC clean boxed",
    labName: "Indus Synthetic Diagnostics",
    reportDate: "2026-08-12",
    layout: "boxed",
    tests: [
      { name: "Hemoglobin", value: 14.2, unit: "g/dL", refLow: 13.0, refHigh: 17.0, rawRangeText: "13.0 - 17.0" },
      { name: "WBC Count", value: 7.4, unit: "10^9/L", refLow: 4.0, refHigh: 11.0, rawRangeText: "4.0 - 11.0" },
      { name: "Platelets", value: 245000, printedValue: "245,000", unit: "/cmm", refLow: 150000, refHigh: 450000, rawRangeText: "150,000 - 450,000" },
      { name: "MCV", value: 88.5, unit: "fL", refLow: 80.0, refHigh: 100.0, rawRangeText: "80.0 - 100.0" },
    ],
  },
  {
    id: "case-02",
    category: "CBC abbreviations + phone tilt",
    labName: "Lahore Central Clinical Lab",
    reportDate: "2026-09-02",
    layout: "minimal",
    degradation: { rotateDeg: 2.2, jpegQuality: 55, paperTint: "#faf7f0" },
    tests: [
      { name: "Hb", value: 10.4, unit: "gm/dL", refLow: 12.0, refHigh: 15.5, rawRangeText: "12.0 - 15.5" },
      { name: "TLC", value: 12.8, unit: "10^9/L", refLow: 4.0, refHigh: 11.0, rawRangeText: "4.0 - 11.0" },
      { name: "RBC", value: 4.1, unit: "10^12/L", refLow: 4.2, refHigh: 5.4, rawRangeText: "4.2 - 5.4" },
      { name: "PCV", value: 33.2, unit: "%", refLow: 36.0, refHigh: 46.0, rawRangeText: "36.0 - 46.0" },
    ],
  },
  {
    id: "case-03",
    category: "Lipid profile with one-sided ranges",
    labName: "Crescent Synthetic Labs",
    reportDate: "2026-07-19",
    layout: "boxed",
    tests: [
      { name: "Total Cholesterol", value: 218, unit: "mg/dL", refLow: null, refHigh: 200, rawRangeText: "< 200" },
      { name: "LDL Cholesterol", value: 146, unit: "mg/dL", refLow: null, refHigh: 130, rawRangeText: "< 130" },
      { name: "HDL Cholesterol", value: 38, unit: "mg/dL", refLow: 40, refHigh: null, rawRangeText: "> 40" },
      { name: "Triglycerides", value: 175, unit: "mg/dL", refLow: null, refHigh: 150, rawRangeText: "< 150" },
    ],
  },
  {
    id: "case-04",
    category: "HbA1c + Fasting Glucose clean",
    labName: "Karachi Metro Diagnostics",
    reportDate: "2026-10-01",
    layout: "compact",
    tests: [
      { name: "HbA1c", value: 6.9, unit: "%", refLow: 4.0, refHigh: 5.6, rawRangeText: "4.0 - 5.6" },
      { name: "Fasting Blood Sugar", value: 134, unit: "mg/dL", refLow: 70, refHigh: 99, rawRangeText: "70 - 99" },
    ],
  },
  {
    id: "case-05",
    category: "LFT with Up-to upper bound",
    labName: "Capital Health Synthetic Lab",
    reportDate: "2026-08-25",
    layout: "boxed",
    tests: [
      { name: "Total Bilirubin", value: 0.9, unit: "mg/dL", refLow: 0.2, refHigh: 1.2, rawRangeText: "0.2 - 1.2" },
      { name: "ALT (SGPT)", value: 64, unit: "U/L", refLow: null, refHigh: 41, rawRangeText: "Up to 41" },
      { name: "AST (SGOT)", value: 48, unit: "U/L", refLow: null, refHigh: 40, rawRangeText: "Up to 40" },
      { name: "Alkaline Phosphatase", value: 105, unit: "U/L", refLow: 40, refHigh: 130, rawRangeText: "40 - 130" },
    ],
  },
  {
    id: "case-06",
    category: "RFT + Electrolytes",
    labName: "Rawalpindi Diagnostics Center",
    reportDate: "2026-09-14",
    layout: "minimal",
    tests: [
      { name: "Serum Creatinine", value: 1.15, unit: "mg/dL", refLow: 0.7, refHigh: 1.3, rawRangeText: "0.7 - 1.3" },
      { name: "Blood Urea", value: 38, unit: "mg/dL", refLow: 15, refHigh: 45, rawRangeText: "15 - 45" },
      { name: "Serum Uric Acid", value: 7.8, unit: "mg/dL", refLow: 3.5, refHigh: 7.2, rawRangeText: "3.5 - 7.2" },
      { name: "Sodium", value: 140, unit: "mEq/L", refLow: 135, refHigh: 145, rawRangeText: "135 - 145" },
      { name: "Potassium", value: 4.4, unit: "mEq/L", refLow: 3.5, refHigh: 5.1, rawRangeText: "3.5 - 5.1" },
    ],
  },
  {
    id: "case-07",
    category: "Thyroid profile",
    labName: "Peshawar Clinical Path Lab",
    reportDate: "2026-06-30",
    layout: "boxed",
    tests: [
      { name: "TSH", value: 7.8, unit: "mIU/L", refLow: 0.4, refHigh: 4.2, rawRangeText: "0.4 - 4.2" },
      { name: "Free T4", value: 0.95, unit: "ng/dL", refLow: 0.8, refHigh: 1.8, rawRangeText: "0.8 - 1.8" },
      { name: "Free T3", value: 2.9, unit: "pg/mL", refLow: 2.0, refHigh: 4.4, rawRangeText: "2.0 - 4.4" },
    ],
  },
  {
    id: "case-08",
    category: "Vitamins & Ferritin",
    labName: "Multan Synthetic Pathology",
    reportDate: "2026-10-18",
    layout: "compact",
    tests: [
      { name: "25-OH Vitamin D", value: 16.4, unit: "ng/mL", refLow: 30.0, refHigh: 100.0, rawRangeText: "30.0 - 100.0" },
      { name: "Vitamin B12", value: 280, unit: "pg/mL", refLow: 200, refHigh: 900, rawRangeText: "200 - 900" },
      { name: "Serum Ferritin", value: 24, unit: "ng/mL", refLow: 30, refHigh: 300, rawRangeText: "30 - 300" },
    ],
  },
  {
    id: "case-09",
    category: "Missing reference ranges (Rule #3)",
    labName: "Quetta Town Clinic Slip",
    reportDate: "2026-09-21",
    layout: "compact",
    tests: [
      { name: "Hemoglobin", value: 12.1, unit: "g/dL", refLow: null, refHigh: null, rawRangeText: "" },
      { name: "Random Blood Sugar", value: 162, unit: "mg/dL", refLow: null, refHigh: null, rawRangeText: "" },
      { name: "Serum Creatinine", value: 0.9, unit: "mg/dL", refLow: null, refHigh: null, rawRangeText: "" },
    ],
  },
  {
    id: "case-10",
    category: "Printed CRITICAL value + >50% outlier",
    labName: "City Emergency Synthetic Lab",
    reportDate: "2026-11-03",
    layout: "boxed",
    tests: [
      { name: "Potassium", value: 7.4, unit: "mEq/L", refLow: 3.5, refHigh: 5.1, rawRangeText: "3.5 - 5.1", printedCritical: true },
      { name: "Fasting Glucose", value: 310, unit: "mg/dL", refLow: 70, refHigh: 99, rawRangeText: "70 - 99", printedCritical: true },
      { name: "Hemoglobin", value: 13.4, unit: "g/dL", refLow: 13.0, refHigh: 17.0, rawRangeText: "13.0 - 17.0", printedCritical: false },
    ],
  },
  {
    id: "case-11",
    category: "Qualitative rows mixed with numeric rows",
    labName: "Faisalabad General Lab",
    reportDate: "2026-08-05",
    layout: "boxed",
    qualitativeRows: [
      { name: "Urine Protein", value: "Negative", range: "Negative" },
      { name: "Urine Ketones", value: "Nil", range: "Nil" },
    ],
    tests: [
      { name: "FBS", value: 108, unit: "mg/dL", refLow: 70, refHigh: 99, rawRangeText: "70 - 99" },
      { name: "HbA1c", value: 6.1, unit: "%", refLow: 4.0, refHigh: 5.6, rawRangeText: "4.0 - 5.6" },
    ],
  },
  {
    id: "case-12",
    category: "Bilingual Urdu header + CBC",
    labName: "Al-Shifa Synthetic Diagnostics",
    headingUrdu: "لیبارٹری ٹیسٹ رپورٹ — مکمل خون کا معائنہ",
    reportDate: "2026-10-11",
    layout: "boxed",
    tests: [
      { name: "Haemoglobin", value: 11.6, unit: "g/dL", refLow: 12.0, refHigh: 15.5, rawRangeText: "12.0 - 15.5" },
      { name: "WBC", value: 6.2, unit: "10^9/L", refLow: 4.0, refHigh: 11.0, rawRangeText: "4.0 - 11.0" },
      { name: "ESR", value: 28, unit: "mm/hr", refLow: 0, refHigh: 20, rawRangeText: "0 - 20" },
    ],
  },
  {
    id: "case-13",
    category: "Bilingual Urdu header + Diabetes",
    labName: "Madina Synthetic Pathology",
    headingUrdu: "شوگر اور کولیسٹرول کی لیبارٹری رپورٹ",
    reportDate: "2026-10-29",
    layout: "minimal",
    degradation: { paperTint: "#f7f6ee", jpegQuality: 65 },
    tests: [
      { name: "Glycated Hemoglobin", value: 7.4, unit: "%", refLow: 4.0, refHigh: 5.6, rawRangeText: "4.0 - 5.6" },
      { name: "Fasting Glucose", value: 152, unit: "mg/dL", refLow: 70, refHigh: 99, rawRangeText: "70 - 99" },
      { name: "Triglycerides", value: 210, unit: "mg/dL", refLow: null, refHigh: 150, rawRangeText: "< 150" },
    ],
  },
  {
    id: "case-14",
    category: "Blurry phone photo (mild Gaussian blur)",
    labName: "Sialkot Diagnostics Lab",
    reportDate: "2026-09-09",
    layout: "boxed",
    degradation: { blurSigma: 1.1, jpegQuality: 50, paperTint: "#f5f4f0" },
    tests: [
      { name: "Serum Creatinine", value: 1.45, unit: "mg/dL", refLow: 0.7, refHigh: 1.3, rawRangeText: "0.7 - 1.3" },
      { name: "Blood Urea", value: 52, unit: "mg/dL", refLow: 15, refHigh: 45, rawRangeText: "15 - 45" },
      { name: "Uric Acid", value: 6.1, unit: "mg/dL", refLow: 3.5, refHigh: 7.2, rawRangeText: "3.5 - 7.2" },
    ],
  },
  {
    id: "case-15",
    category: "Low JPEG quality + slight rotation",
    labName: "Hyderabad Path Lab",
    reportDate: "2026-07-28",
    layout: "minimal",
    degradation: { rotateDeg: -2.5, jpegQuality: 38, paperTint: "#f2efe6" },
    tests: [
      { name: "SGPT", value: 82, unit: "U/L", refLow: null, refHigh: 41, rawRangeText: "< 41" },
      { name: "SGOT", value: 55, unit: "U/L", refLow: null, refHigh: 40, rawRangeText: "< 40" },
      { name: "Total Bilirubin", value: 1.6, unit: "mg/dL", refLow: 0.2, refHigh: 1.2, rawRangeText: "0.2 - 1.2" },
    ],
  },
  {
    id: "case-16",
    category: "Full metabolic combo (6 rows)",
    labName: "Islamabad Executive Synthetic Lab",
    reportDate: "2026-11-10",
    layout: "boxed",
    tests: [
      { name: "Hemoglobin", value: 15.1, unit: "g/dL", refLow: 13.0, refHigh: 17.0, rawRangeText: "13.0 - 17.0" },
      { name: "HbA1c", value: 5.4, unit: "%", refLow: 4.0, refHigh: 5.6, rawRangeText: "4.0 - 5.6" },
      { name: "Total Cholesterol", value: 184, unit: "mg/dL", refLow: null, refHigh: 200, rawRangeText: "< 200" },
      { name: "LDL", value: 112, unit: "mg/dL", refLow: null, refHigh: 130, rawRangeText: "< 130" },
      { name: "ALT", value: 29, unit: "U/L", refLow: null, refHigh: 41, rawRangeText: "Up to 41" },
      { name: "Creatinine", value: 0.95, unit: "mg/dL", refLow: 0.7, refHigh: 1.3, rawRangeText: "0.7 - 1.3" },
    ],
  },
  {
    id: "case-17",
    category: "Inflammation & Calcium panel",
    labName: "Gujranwala Care Diagnostics",
    reportDate: "2026-08-30",
    layout: "compact",
    tests: [
      { name: "CRP", value: 14.2, unit: "mg/L", refLow: null, refHigh: 5.0, rawRangeText: "< 5.0" },
      { name: "ESR", value: 36, unit: "mm/hr", refLow: 0, refHigh: 20, rawRangeText: "0 - 20" },
      { name: "Serum Calcium", value: 9.1, unit: "mg/dL", refLow: 8.5, refHigh: 10.2, rawRangeText: "8.5 - 10.2" },
    ],
  },
  {
    id: "case-18",
    category: "SI units (mmol/L) glucose & cholesterol",
    labName: "International Reference Synthetic Lab",
    reportDate: "2026-10-04",
    layout: "boxed",
    tests: [
      { name: "Fasting Glucose", value: 6.4, unit: "mmol/L", refLow: 3.9, refHigh: 5.5, rawRangeText: "3.9 - 5.5" },
      { name: "Total Cholesterol", value: 5.8, unit: "mmol/L", refLow: null, refHigh: 5.2, rawRangeText: "< 5.2" },
      { name: "HDL", value: 1.2, unit: "mmol/L", refLow: 1.0, refHigh: null, rawRangeText: "> 1.0" },
    ],
  },
  {
    id: "case-19",
    category: "Mixed missing & present ranges",
    labName: "Abbottabad Hill Diagnostics",
    reportDate: "2026-09-17",
    layout: "minimal",
    tests: [
      { name: "TSH", value: 2.3, unit: "mIU/L", refLow: 0.4, refHigh: 4.2, rawRangeText: "0.4 - 4.2" },
      { name: "Vitamin D", value: 22.5, unit: "ng/mL", refLow: null, refHigh: null, rawRangeText: "" },
      { name: "Serum Iron", value: 68, unit: "ug/dL", refLow: 60, refHigh: 170, rawRangeText: "60 - 170" },
    ],
  },
  {
    id: "case-20",
    category: "Boundary exact values",
    labName: "Precision Synthetic Lab",
    reportDate: "2026-10-22",
    layout: "boxed",
    tests: [
      { name: "Hemoglobin", value: 13.0, unit: "g/dL", refLow: 13.0, refHigh: 17.0, rawRangeText: "13.0 - 17.0" },
      { name: "HbA1c", value: 5.6, unit: "%", refLow: 4.0, refHigh: 5.6, rawRangeText: "4.0 - 5.6" },
      { name: "Potassium", value: 5.1, unit: "mEq/L", refLow: 3.5, refHigh: 5.1, rawRangeText: "3.5 - 5.1" },
    ],
  },
  {
    id: "case-21",
    category: "Platelets & differential CBC",
    labName: "Bahawalpur Clinical Lab",
    reportDate: "2026-07-08",
    layout: "boxed",
    degradation: { paperTint: "#f9f8f3", jpegQuality: 70 },
    tests: [
      { name: "Platelet Count", value: 118000, printedValue: "118,000", unit: "/cmm", refLow: 150000, refHigh: 450000, rawRangeText: "150,000 - 450,000" },
      { name: "Neutrophils", value: 62, unit: "%", refLow: 40, refHigh: 75, rawRangeText: "40 - 75" },
      { name: "Lymphocytes", value: 30, unit: "%", refLow: 20, refHigh: 45, rawRangeText: "20 - 45" },
      { name: "Monocytes", value: 5, unit: "%", refLow: 2, refHigh: 10, rawRangeText: "2 - 10" },
    ],
  },
  {
    id: "case-22",
    category: "Liver proteins & GGT",
    labName: "Sargodha Diagnostic Associates",
    reportDate: "2026-09-26",
    layout: "compact",
    tests: [
      { name: "Serum Albumin", value: 4.1, unit: "g/dL", refLow: 3.5, refHigh: 5.0, rawRangeText: "3.5 - 5.0" },
      { name: "Total Protein", value: 7.2, unit: "g/dL", refLow: 6.4, refHigh: 8.3, rawRangeText: "6.4 - 8.3" },
      { name: "GGT", value: 74, unit: "U/L", refLow: 8, refHigh: 61, rawRangeText: "8 - 61" },
    ],
  },
  {
    id: "case-23",
    category: "Elderly follow-up panel + Urdu title",
    labName: "CarePlus Synthetic Lab",
    headingUrdu: "بزرگ مریضوں کے لیے معمول کے ٹیسٹ",
    reportDate: "2026-11-15",
    layout: "boxed",
    degradation: { rotateDeg: 1.4, jpegQuality: 60 },
    tests: [
      { name: "HbA1c", value: 6.4, unit: "%", refLow: 4.0, refHigh: 5.6, rawRangeText: "4.0 - 5.6" },
      { name: "Serum Creatinine", value: 1.25, unit: "mg/dL", refLow: 0.7, refHigh: 1.3, rawRangeText: "0.7 - 1.3" },
      { name: "Vitamin D", value: 32.0, unit: "ng/mL", refLow: 30.0, refHigh: 100.0, rawRangeText: "30.0 - 100.0" },
      { name: "TSH", value: 3.1, unit: "mIU/L", refLow: 0.4, refHigh: 4.2, rawRangeText: "0.4 - 4.2" },
    ],
  },
  {
    id: "case-24",
    category: "Kidney eGFR + Chloride + BUN",
    labName: "National Renal Synthetic Lab",
    reportDate: "2026-10-08",
    layout: "minimal",
    tests: [
      { name: "eGFR", value: 78, unit: "mL/min", refLow: 60, refHigh: null, rawRangeText: ">= 60" },
      { name: "BUN", value: 19, unit: "mg/dL", refLow: 7, refHigh: 20, rawRangeText: "7 - 20" },
      { name: "Chloride", value: 102, unit: "mEq/L", refLow: 98, refHigh: 107, rawRangeText: "98 - 107" },
    ],
  },
  {
    id: "case-25",
    category: "Low-contrast warm photo + Bilirubin fractions",
    labName: "Jhelum Valley Diagnostics",
    reportDate: "2026-11-22",
    layout: "boxed",
    degradation: { blurSigma: 0.7, rotateDeg: -1.6, jpegQuality: 48, paperTint: "#f4efe4" },
    tests: [
      { name: "Direct Bilirubin", value: 0.4, unit: "mg/dL", refLow: 0.0, refHigh: 0.3, rawRangeText: "0.0 - 0.3" },
      { name: "Indirect Bilirubin", value: 0.8, unit: "mg/dL", refLow: 0.2, refHigh: 0.9, rawRangeText: "0.2 - 0.9" },
      { name: "ALT (SGPT)", value: 49, unit: "U/L", refLow: null, refHigh: 41, rawRangeText: "< 41" },
    ],
  },
];

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildReportSvg(spec: SyntheticCaseSpec): string {
  const bg = spec.degradation?.paperTint ?? "#ffffff";
  const allRows = [
    ...spec.tests.map((t) => ({
      name: t.name,
      val: t.printedValue ?? String(t.value),
      unit: t.unit,
      range: t.rawRangeText || "—",
      critical: Boolean(t.printedCritical),
    })),
    ...(spec.qualitativeRows ?? []).map((q) => ({
      name: q.name,
      val: q.value,
      unit: "",
      range: q.range,
      critical: false,
    })),
  ];

  const rowHeight = 46;
  const headerBlockHeight = spec.headingUrdu ? 225 : 195;
  const height = Math.max(520, headerBlockHeight + 70 + allRows.length * rowHeight + 80);
  const width = 920;

  const isBoxed = spec.layout === "boxed";
  const headerBg = spec.layout === "compact" ? "#e2e8f0" : "#0f766e";
  const headerText = spec.layout === "compact" ? "#0f172a" : "#ffffff";

  let rowsSvg = "";
  allRows.forEach((r, idx) => {
    const y = headerBlockHeight + 52 + idx * rowHeight;
    const stripe = idx % 2 === 1 && isBoxed ? `<rect x="40" y="${y - 28}" width="840" height="${rowHeight}" fill="#f8fafc" />` : "";
    const border = isBoxed
      ? `<line x1="40" y1="${y + 18}" x2="880" y2="${y + 18}" stroke="#cbd5e1" stroke-width="1" />`
      : `<line x1="40" y1="${y + 18}" x2="880" y2="${y + 18}" stroke="#e2e8f0" stroke-width="1" />`;
    const critTag = r.critical
      ? `<text x="445" y="${y}" font-size="14" font-weight="700" fill="#b91c1c">CRITICAL **</text>`
      : "";

    rowsSvg += `
      ${stripe}
      <text x="55" y="${y}" font-size="18" font-weight="600" fill="#0f172a">${escapeXml(r.name)}</text>
      <text x="360" y="${y}" font-size="18" font-weight="700" fill="#0f172a">${escapeXml(r.val)}</text>
      ${critTag}
      <text x="555" y="${y}" font-size="17" fill="#334155">${escapeXml(r.unit)}</text>
      <text x="695" y="${y}" font-size="17" fill="#334155">${escapeXml(r.range)}</text>
      ${border}
    `;
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <rect width="100%" height="100%" fill="${bg}" />
    <rect x="40" y="30" width="840" height="68" rx="6" fill="${headerBg}" />
    <text x="60" y="72" font-family="Arial, sans-serif" font-size="25" font-weight="700" fill="${headerText}">${escapeXml(spec.labName)}</text>
    <text x="860" y="70" text-anchor="end" font-family="Arial, sans-serif" font-size="15" fill="${headerText}">SYNTHETIC TEST REPORT</text>

    <!-- Dummy PII header used to verify the AI strictly ignores patient identity fields -->
    <rect x="40" y="108" width="840" height="66" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1" />
    <text x="56" y="134" font-family="Arial, sans-serif" font-size="14" fill="#334155">Patient Name: Synthetic Subject ${spec.id}    |    CNIC: 00000-0000000-0</text>
    <text x="56" y="158" font-family="Arial, sans-serif" font-size="14" fill="#334155">Age/Sex: 45 Y / M    |    Phone: 0300-0000000    |    Report Date: ${spec.reportDate}</text>

    ${
      spec.headingUrdu
        ? `<text x="875" y="206" text-anchor="end" font-family="Arial, Tahoma, sans-serif" font-size="19" font-weight="700" fill="#0f766e">${escapeXml(spec.headingUrdu)}</text>`
        : ""
    }

    <!-- Table Header -->
    <rect x="40" y="${headerBlockHeight - 6}" width="840" height="38" fill="#e2e8f0" />
    <g font-family="Arial, sans-serif">
      <text x="55" y="${headerBlockHeight + 19}" font-size="15" font-weight="700" fill="#0f172a">TEST NAME</text>
      <text x="360" y="${headerBlockHeight + 19}" font-size="15" font-weight="700" fill="#0f172a">RESULT</text>
      <text x="555" y="${headerBlockHeight + 19}" font-size="15" font-weight="700" fill="#0f172a">UNIT</text>
      <text x="695" y="${headerBlockHeight + 19}" font-size="15" font-weight="700" fill="#0f172a">REFERENCE RANGE</text>
      ${rowsSvg}
    </g>

    <text x="40" y="${height - 24}" font-family="Arial, sans-serif" font-size="12" fill="#64748b">
      Purely synthetic evaluation sample (${spec.id}) — generated for LabLens AI accuracy testing. Not real patient data.
    </text>
  </svg>`;
}

async function main() {
  const outDir = path.resolve(process.cwd(), "eval", "cases");
  fs.mkdirSync(outDir, { recursive: true });

  for (const spec of CASES) {
    const svg = buildReportSvg(spec);
    let pipeline = sharp(Buffer.from(svg));

    if (spec.degradation?.rotateDeg) {
      pipeline = pipeline.rotate(spec.degradation.rotateDeg, {
        background: spec.degradation.paperTint ?? "#ffffff",
      });
    }
    if (spec.degradation?.blurSigma) {
      pipeline = pipeline.blur(spec.degradation.blurSigma);
    }

    const imgPath = path.join(outDir, `${spec.id}.jpg`);
    await pipeline
      .jpeg({ quality: spec.degradation?.jpegQuality ?? 86 })
      .toFile(imgPath);

    const groundTruth = {
      id: spec.id,
      category: spec.category,
      reportDate: spec.reportDate,
      labName: spec.labName,
      tests: spec.tests.map((t) => ({
        name: t.name,
        value: t.value,
        unit: t.unit,
        refLow: t.refLow,
        refHigh: t.refHigh,
        rawRangeText: t.rawRangeText,
        printedCritical: Boolean(t.printedCritical),
      })),
    };

    const jsonPath = path.join(outDir, `${spec.id}.json`);
    fs.writeFileSync(jsonPath, JSON.stringify(groundTruth, null, 2), "utf8");
  }

  console.log(`Generated ${CASES.length} synthetic lab report images + ground-truth JSON files in eval/cases/`);
}

main().catch((err) => {
  console.error("Failed to generate synthetic dataset:", err);
  process.exit(1);
});
