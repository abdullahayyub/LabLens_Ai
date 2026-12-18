import { z } from "zod";

/**
 * Shared Zod validation schemas for all API requests and AI structured outputs.
 * Every API route validates incoming payloads and AI responses through these schemas.
 */

// ---------------------------------------------------------------------------
// Auth & Profile Schemas
// ---------------------------------------------------------------------------

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must be 80 characters or fewer"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100, "Password is too long"),
  language: z.enum(["en", "ur"]).optional().default("en"),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address"),
  password: z.string().min(1, "Please enter your password"),
});

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must be 80 characters or fewer")
    .optional(),
  language: z.enum(["en", "ur"]).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Please enter your current password"),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters")
    .max(100, "Password is too long"),
});

// ---------------------------------------------------------------------------
// Helper: Safe numeric coercion for AI-extracted values & reference bounds
// ---------------------------------------------------------------------------

/**
 * Coerces a numeric string like "13.5", "< 130", or "1,250" into a finite number,
 * or returns null if the field is empty or non-numeric.
 */
export function coerceOptionalNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  if (typeof val === "number") return Number.isFinite(val) ? val : null;
  if (typeof val === "string") {
    const cleaned = val.replace(/,/g, "").trim();
    if (!cleaned) return null;
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

// ---------------------------------------------------------------------------
// AI Call 1 — Vision Extraction Output Schema
// ---------------------------------------------------------------------------

export const rawExtractedTestSchema = z.object({
  name: z.string().trim().min(1).transform((s) => s.slice(0, 120)),
  value: z.union([z.number(), z.string(), z.null()]).optional(),
  unit: z
    .string()
    .trim()
    .nullish()
    .transform((s) => (s ? s.slice(0, 40) : "")),
  refLow: z.union([z.number(), z.string(), z.null()]).optional().default(null),
  refHigh: z.union([z.number(), z.string(), z.null()]).optional().default(null),
  rawRangeText: z
    .string()
    .trim()
    .nullish()
    .transform((s) => (s ? s.slice(0, 80) : "")),
  printedCritical: z
    .union([z.boolean(), z.string(), z.null()])
    .optional()
    .transform((v) => v === true || v === "true"),
});

export const aiExtractionResponseSchema = z.object({
  reportDate: z.string().trim().nullish().default(null),
  labName: z
    .string()
    .trim()
    .nullish()
    .transform((s) => (s ? s.slice(0, 120) : "")),
  tests: z.array(rawExtractedTestSchema).max(200),
});

export interface VerifiedExtractedTest {
  name: string;
  value: number;
  unit: string;
  refLow: number | null;
  refHigh: number | null;
  rawRangeText: string;
  printedCritical: boolean;
}

/**
 * Validates raw AI extraction JSON with Zod, coerces numeric strings,
 * and drops rows that do not have a valid numeric value (Pipeline Step 5).
 */
export function parseAndVerifyExtraction(raw: unknown): {
  reportDate: string | null;
  labName: string;
  tests: VerifiedExtractedTest[];
  droppedCount: number;
} {
  const parsed = aiExtractionResponseSchema.parse(raw);

  const validTests: VerifiedExtractedTest[] = [];
  let droppedCount = 0;

  for (const row of parsed.tests) {
    const numericValue = coerceOptionalNumber(row.value);
    if (numericValue === null) {
      droppedCount += 1;
      continue;
    }

    validTests.push({
      name: row.name,
      value: numericValue,
      unit: row.unit ?? "",
      refLow: coerceOptionalNumber(row.refLow),
      refHigh: coerceOptionalNumber(row.refHigh),
      rawRangeText: row.rawRangeText ?? "",
      printedCritical: Boolean(row.printedCritical),
    });
  }

  return {
    reportDate: parsed.reportDate || null,
    labName: parsed.labName ?? "",
    tests: validTests,
    droppedCount,
  };
}

// ---------------------------------------------------------------------------
// Human Confirmation -> Create Report Request Schema (POST /api/reports)
// ---------------------------------------------------------------------------

export const confirmedTestSchema = z.object({
  displayName: z.string().trim().min(1, "Test name is required").max(120),
  value: z.coerce.number().refine(Number.isFinite, "Value must be a valid number"),
  unit: z.string().trim().max(40).optional().default(""),
  refLow: z.number().finite().nullable().optional().default(null),
  refHigh: z.number().finite().nullable().optional().default(null),
  rawRangeText: z.string().trim().max(80).optional().default(""),
  printedCritical: z.boolean().optional().default(false),
});

export const createReportSchema = z.object({
  personId: z.string().trim().optional(),
  reportDate: z.string().trim().min(4, "Report date is required"),
  labName: z.string().trim().max(120).optional().default(""),
  fieldsCorrectedCount: z.number().int().min(0).max(1000).optional().default(0),
  totalFields: z.number().int().min(0).max(1000).optional().default(0),
  tests: z
    .array(confirmedTestSchema)
    .min(1, "Please confirm at least one lab test row")
    .max(120, "Maximum 120 tests per report"),
});

// ---------------------------------------------------------------------------
// AI Call 2 — Plain-Language Explanation Output Schema
// ---------------------------------------------------------------------------

export const aiTestExplanationSchema = z.object({
  testKey: z.string().trim().min(1),
  explanation: z.string().trim().min(10).max(1200),
  explanationUr: z.string().trim().max(1600).optional().default(""),
});

export const aiExplanationResponseSchema = z.object({
  summary: z.string().trim().min(10).max(1500),
  summaryUr: z.string().trim().max(2000).optional().default(""),
  explanations: z.array(aiTestExplanationSchema),
  questions: z.array(z.string().trim().min(5).max(300)).min(5).max(8),
  questionsUr: z.array(z.string().trim().min(3).max(400)).optional().default([]),
});

// ---------------------------------------------------------------------------
// Feedback & Person Profile Schemas
// ---------------------------------------------------------------------------

export const feedbackSchema = z.object({
  helpful: z.boolean(),
  extractionCorrect: z.boolean(),
  comment: z.string().trim().max(500).optional().default(""),
});

export const createPersonSchema = z.object({
  label: z
    .string()
    .trim()
    .min(1, "Profile name is required")
    .max(50, "Profile name must be 50 characters or fewer"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateReportInput = z.infer<typeof createReportSchema>;
export type AiExplanationOutput = z.infer<typeof aiExplanationResponseSchema>;
