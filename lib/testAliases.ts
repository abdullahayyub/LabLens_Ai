/**
 * Canonical test-name alias dictionary and unit normalizer.
 *
 * Labs across Pakistan (Chughtai, Aga Khan, Shaukat Khanum, IDC, Essa Lab, etc.)
 * print the same test with different abbreviations ("Hb", "Haemoglobin", "HGB").
 * Mapping aliases to one canonical `testKey` allows history trend charts to connect
 * readings across different labs accurately.
 */

const ALIAS_MAP: Record<string, string> = {
  // CBC (Complete Blood Count)
  hb: "hemoglobin",
  hgb: "hemoglobin",
  haemoglobin: "hemoglobin",
  hemoglobin: "hemoglobin",
  "hemoglobin hb": "hemoglobin",
  "haemoglobin hb": "hemoglobin",
  wbc: "wbc",
  tlc: "wbc",
  "total leukocyte count": "wbc",
  "total leucocyte count": "wbc",
  "white blood cell count": "wbc",
  "white blood cells": "wbc",
  "wbc count": "wbc",
  rbc: "rbc",
  "red blood cell count": "rbc",
  "red blood cells": "rbc",
  "rbc count": "rbc",
  plt: "platelets",
  platelets: "platelets",
  "platelet count": "platelets",
  pcv: "hematocrit",
  hct: "hematocrit",
  hematocrit: "hematocrit",
  haematocrit: "hematocrit",
  "packed cell volume": "hematocrit",
  mcv: "mcv",
  mch: "mch",
  mchc: "mchc",
  esr: "esr",
  "erythrocyte sedimentation rate": "esr",
  neutrophils: "neutrophils",
  polymorphs: "neutrophils",
  lymphocytes: "lymphocytes",
  monocytes: "monocytes",
  eosinophils: "eosinophils",
  basophils: "basophils",

  // Blood Sugar & Diabetes
  hba1c: "hba1c",
  "hb a1c": "hba1c",
  a1c: "hba1c",
  "glycated hemoglobin": "hba1c",
  "glycated haemoglobin": "hba1c",
  "glycosylated hemoglobin": "hba1c",
  "glycosylated haemoglobin": "hba1c",
  fbs: "fasting_glucose",
  "fasting blood sugar": "fasting_glucose",
  "fasting blood glucose": "fasting_glucose",
  "fasting glucose": "fasting_glucose",
  "glucose fasting": "fasting_glucose",
  "blood glucose fasting": "fasting_glucose",
  rbs: "random_glucose",
  "random blood sugar": "random_glucose",
  "random blood glucose": "random_glucose",
  "random glucose": "random_glucose",
  "glucose random": "random_glucose",

  // Lipid Profile
  "total cholesterol": "total_cholesterol",
  "cholesterol total": "total_cholesterol",
  "serum cholesterol": "total_cholesterol",
  cholesterol: "total_cholesterol",
  ldl: "ldl_cholesterol",
  "ldl c": "ldl_cholesterol",
  "ldl cholesterol": "ldl_cholesterol",
  "low density lipoprotein": "ldl_cholesterol",
  hdl: "hdl_cholesterol",
  "hdl c": "hdl_cholesterol",
  "hdl cholesterol": "hdl_cholesterol",
  "high density lipoprotein": "hdl_cholesterol",
  triglycerides: "triglycerides",
  "serum triglycerides": "triglycerides",
  tg: "triglycerides",
  vldl: "vldl_cholesterol",
  "vldl cholesterol": "vldl_cholesterol",

  // LFT (Liver Function Tests)
  alt: "alt_sgpt",
  sgpt: "alt_sgpt",
  "alt sgpt": "alt_sgpt",
  "sgpt alt": "alt_sgpt",
  "alanine aminotransferase": "alt_sgpt",
  "alanine transaminase": "alt_sgpt",
  ast: "ast_sgot",
  sgot: "ast_sgot",
  "ast sgot": "ast_sgot",
  "sgot ast": "ast_sgot",
  "aspartate aminotransferase": "ast_sgot",
  alp: "alkaline_phosphatase",
  "alkaline phosphatase": "alkaline_phosphatase",
  "alk phosphatase": "alkaline_phosphatase",
  "total bilirubin": "total_bilirubin",
  "bilirubin total": "total_bilirubin",
  "s bilirubin total": "total_bilirubin",
  "serum bilirubin total": "total_bilirubin",
  "direct bilirubin": "direct_bilirubin",
  "bilirubin direct": "direct_bilirubin",
  "indirect bilirubin": "indirect_bilirubin",
  "bilirubin indirect": "indirect_bilirubin",
  ggt: "ggt",
  "gamma gt": "ggt",
  albumin: "albumin",
  "serum albumin": "albumin",
  "total protein": "total_protein",
  "total proteins": "total_protein",

  // RFT (Renal / Kidney Function Tests) & Electrolytes
  creatinine: "creatinine",
  "serum creatinine": "creatinine",
  "s creatinine": "creatinine",
  urea: "urea",
  "blood urea": "urea",
  "serum urea": "urea",
  bun: "bun",
  "blood urea nitrogen": "bun",
  "uric acid": "uric_acid",
  "serum uric acid": "uric_acid",
  egfr: "egfr",
  "estimated gfr": "egfr",
  sodium: "sodium",
  "serum sodium": "sodium",
  na: "sodium",
  potassium: "potassium",
  "serum potassium": "potassium",
  k: "potassium",
  chloride: "chloride",
  "serum chloride": "chloride",
  cl: "chloride",

  // Thyroid Profile
  tsh: "tsh",
  "serum tsh": "tsh",
  "thyroid stimulating hormone": "tsh",
  ft4: "free_t4",
  "free t4": "free_t4",
  "t4 free": "free_t4",
  "free thyroxine": "free_t4",
  ft3: "free_t3",
  "free t3": "free_t3",
  "t3 free": "free_t3",
  "total t4": "total_t4",
  t4: "total_t4",
  "total t3": "total_t3",
  t3: "total_t3",

  // Vitamins, Iron & Inflammation
  "vitamin d": "vitamin_d",
  "vit d": "vitamin_d",
  "vitamin d3": "vitamin_d",
  "25 oh vitamin d": "vitamin_d",
  "25 hydroxy vitamin d": "vitamin_d",
  "vitamin d 25 oh": "vitamin_d",
  "vitamin b12": "vitamin_b12",
  "vit b12": "vitamin_b12",
  b12: "vitamin_b12",
  cobalamin: "vitamin_b12",
  ferritin: "ferritin",
  "serum ferritin": "ferritin",
  iron: "serum_iron",
  "serum iron": "serum_iron",
  calcium: "calcium",
  "serum calcium": "calcium",
  ca: "calcium",
  crp: "crp",
  "c reactive protein": "crp",
};

/**
 * Strips punctuation and collapses whitespace so "HbA1c (HPLC)" or "ALT / SGPT"
 * cleanly matches our alias dictionary.
 */
function cleanNameForLookup(rawName: string): string {
  return rawName
    .toLowerCase()
    .replace(/[()[\]{},.;:/\\+\-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Maps any lab test display name to a canonical snake_case `testKey`.
 * Known aliases return a standardized key; unknown tests return a clean slug.
 */
export function resolveTestKey(rawName: string): string {
  const cleaned = cleanNameForLookup(rawName);
  if (!cleaned) return "unknown_test";

  if (ALIAS_MAP[cleaned]) {
    return ALIAS_MAP[cleaned];
  }

  // Also check without trailing parenthetical notes, e.g., "Hemoglobin (Automated)" -> "hemoglobin"
  const beforeParen = cleanNameForLookup(rawName.split("(")[0] ?? "");
  if (beforeParen && ALIAS_MAP[beforeParen]) {
    return ALIAS_MAP[beforeParen];
  }

  // Deterministic snake_case fallback for unlisted tests
  return cleaned.replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "unknown_test";
}

const UNIT_CANONICAL_MAP: Record<string, string> = {
  "g/dl": "g/dL",
  "gm/dl": "g/dL",
  "gms/dl": "g/dL",
  "mg/dl": "mg/dL",
  "mmol/l": "mmol/L",
  "umol/l": "umol/L",
  "µmol/l": "umol/L",
  "ng/ml": "ng/mL",
  "pg/ml": "pg/mL",
  "ug/dl": "ug/dL",
  "µg/dl": "ug/dL",
  "u/l": "U/L",
  "iu/l": "U/L",
  "iu/ml": "IU/mL",
  "miu/l": "mIU/L",
  "uiu/ml": "mIU/L",
  "µiu/ml": "mIU/L",
  "meq/l": "mEq/L",
  "%": "%",
  fl: "fL",
  pg: "pg",
  "mm/hr": "mm/hr",
  "mm/1st hr": "mm/hr",
  "10^9/l": "10^9/L",
  "x10^9/l": "10^9/L",
  "10^12/l": "10^12/L",
  "x10^12/l": "10^12/L",
  "10^3/ul": "10^3/uL",
  "x10^3/ul": "10^3/uL",
  "10^3/µl": "10^3/uL",
  "/cmm": "/cmm",
  "/cumm": "/cmm",
};

/**
 * Normalizes capitalization and equivalent spellings of lab units so
 * "g/dl" and "gm/dL" match as the same unit, while genuinely different
 * measurement systems ("mg/dL" vs "mmol/L") stay distinct.
 */
export function normalizeUnit(rawUnit: string | null | undefined): string {
  if (!rawUnit) return "";
  const compact = rawUnit.trim().replace(/\s+/g, " ");
  const key = compact.toLowerCase().replace(/\s+/g, "");
  return UNIT_CANONICAL_MAP[key] ?? UNIT_CANONICAL_MAP[compact.toLowerCase()] ?? compact;
}

/**
 * Returns true if two unit strings represent the same measurement unit.
 */
export function unitsMatch(
  unitA: string | null | undefined,
  unitB: string | null | undefined
): boolean {
  return normalizeUnit(unitA).toLowerCase() === normalizeUnit(unitB).toLowerCase();
}
