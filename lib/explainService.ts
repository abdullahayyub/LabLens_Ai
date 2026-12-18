import { z } from "zod";
import { generateStructuredJSON } from "@/lib/ai";
import {
  buildExplanationPrompt,
  EXPLANATION_STRICT_SAFETY_RETRY_SUFFIX,
  TRANSLATE_URDU_PROMPT,
} from "@/lib/prompts";
import { aiExplanationResponseSchema } from "@/lib/validators";
import {
  checkExplanationPayloadSafety,
  SAFE_FALLBACK_EXPLANATION_EN,
  SAFE_FALLBACK_EXPLANATION_UR,
  SAFE_FALLBACK_QUESTIONS_EN,
  SAFE_FALLBACK_SUMMARY_EN,
  SAFE_FALLBACK_SUMMARY_UR,
} from "@/lib/safety";
import type { FlagStatus } from "@/lib/flags";
import type { TrendDirection } from "@/lib/trends";

export interface SanitizedTestForAI {
  testKey: string;
  displayName: string;
  value: number;
  unit: string;
  refLow: number | null;
  refHigh: number | null;
  flag: FlagStatus;
  trend: TrendDirection;
  previousValue: number | null;
}

export interface SafeExplanationResult {
  summary: string;
  summaryUr: string;
  explanationsByKey: Record<string, { en: string; ur: string }>;
  questions: string[];
  questionsUr: string[];
  usedFallback: boolean;
}

/**
 * AI Call 2: Generates Zod-validated, safety-checked plain-language explanations
 * and 5–8 questions for the doctor.
 *
 * PRIVACY: Receives ONLY sanitized test names, numbers, units, ranges, flags, and trends.
 * SAFETY:  Runs `checkExplanationPayloadSafety` on every LLM response; retries ONCE
 *          with a stricter safety instruction if banned phrases appear; falls back to
 *          guaranteed-safe educational copy if it still fails.
 */
export async function generateSafeExplanations(
  tests: SanitizedTestForAI[],
  includeUrdu: boolean
): Promise<SafeExplanationResult> {
  const systemPrompt = buildExplanationPrompt(includeUrdu);

  // Send strictly sanitized data (never patient identity, never image bytes)
  const userPayload = JSON.stringify(
    {
      includeUrdu,
      tests: tests.map((t) => ({
        testKey: t.testKey,
        name: t.displayName,
        value: t.value,
        unit: t.unit,
        printedRange:
          t.refLow !== null || t.refHigh !== null
            ? `${t.refLow ?? ""} - ${t.refHigh ?? ""}`.trim()
            : "No range on report",
        flag: t.flag,
        trend: t.trend,
        previousValue: t.previousValue,
      })),
    },
    null,
    2
  );

  // Attempt 1 -> Retry once if invalid JSON or safety check fails
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const prompt =
        attempt === 1
          ? systemPrompt
          : systemPrompt + EXPLANATION_STRICT_SAFETY_RETRY_SUFFIX;

      const raw = await generateStructuredJSON({
        systemPrompt: prompt,
        userPayload,
        maxOutputTokens: includeUrdu ? 6144 : 4096,
      });

      const parsed = aiExplanationResponseSchema.parse(raw);
      const safety = checkExplanationPayloadSafety(parsed);

      if (!safety.safe) {
        console.warn(
          `AI explanation safety violation on attempt ${attempt}:`,
          safety.violations.join(", ")
        );
        continue; // Retry with stricter instruction
      }

      const explanationsByKey: Record<string, { en: string; ur: string }> = {};
      for (const item of parsed.explanations) {
        explanationsByKey[item.testKey] = {
          en: item.explanation,
          ur: item.explanationUr ?? "",
        };
      }

      return {
        summary: parsed.summary,
        summaryUr: parsed.summaryUr ?? "",
        explanationsByKey,
        questions: parsed.questions,
        questionsUr: parsed.questionsUr ?? [],
        usedFallback: false,
      };
    } catch (err) {
      console.warn(
        `AI explanation attempt ${attempt} failed:`,
        err instanceof Error ? err.message : "unknown error"
      );
    }
  }

  // Fallback after 2 failed attempts (guaranteed safe, never crashes saving)
  const fallbackByKey: Record<string, { en: string; ur: string }> = {};
  for (const t of tests) {
    fallbackByKey[t.testKey] = {
      en:
        t.flag === "no_range"
          ? "No reference range was printed on your report for this test, so LabLens AI did not flag it. Please review this value with your doctor."
          : t.flag === "normal"
            ? "This value is within the reference range printed on your report."
            : SAFE_FALLBACK_EXPLANATION_EN,
      ur: includeUrdu ? SAFE_FALLBACK_EXPLANATION_UR : "",
    };
  }

  return {
    summary: SAFE_FALLBACK_SUMMARY_EN,
    summaryUr: includeUrdu ? SAFE_FALLBACK_SUMMARY_UR : "",
    explanationsByKey: fallbackByKey,
    questions: SAFE_FALLBACK_QUESTIONS_EN,
    questionsUr: [],
    usedFallback: true,
  };
}

const translateUrduResponseSchema = z.object({
  summaryUr: z.string().trim().min(5).max(2500),
  explanations: z.array(
    z.object({
      testKey: z.string().trim().min(1),
      explanationUr: z.string().trim().min(5).max(2000),
    })
  ),
  questionsUr: z.array(z.string().trim().min(3).max(400)).min(1).max(10),
});

/**
 * Translates an already-saved English explanation payload into Urdu on demand
 * and validates the Urdu output against our safety checker before caching in DB.
 */
export async function generateSafeUrduTranslation(input: {
  summary: string;
  questions: string[];
  explanations: Array<{ testKey: string; displayName: string; explanation: string }>;
}): Promise<{
  summaryUr: string;
  explanationsUrByKey: Record<string, string>;
  questionsUr: string[];
}> {
  const userPayload = JSON.stringify(input, null, 2);

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const prompt =
      attempt === 1
        ? TRANSLATE_URDU_PROMPT
        : TRANSLATE_URDU_PROMPT + EXPLANATION_STRICT_SAFETY_RETRY_SUFFIX;

    try {
      const raw = await generateStructuredJSON({
        systemPrompt: prompt,
        userPayload,
        maxOutputTokens: 5120,
      });

      const parsed = translateUrduResponseSchema.parse(raw);
      const safety = checkExplanationPayloadSafety({
        summaryUr: parsed.summaryUr,
        questionsUr: parsed.questionsUr,
        explanations: parsed.explanations.map((e) => ({
          explanationUr: e.explanationUr,
        })),
      });

      if (!safety.safe) {
        console.warn(
          `Urdu translation safety violation on attempt ${attempt}:`,
          safety.violations.join(", ")
        );
        continue;
      }

      const explanationsUrByKey: Record<string, string> = {};
      for (const item of parsed.explanations) {
        explanationsUrByKey[item.testKey] = item.explanationUr;
      }

      return {
        summaryUr: parsed.summaryUr,
        explanationsUrByKey,
        questionsUr: parsed.questionsUr,
      };
    } catch (err) {
      console.warn(
        `Urdu translation attempt ${attempt} failed:`,
        err instanceof Error ? err.message : "unknown"
      );
    }
  }

  throw new Error("TRANSLATION_FAILED");
}
