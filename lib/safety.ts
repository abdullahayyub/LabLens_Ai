/**
 * Output Safety Checker (Safety Rules #2 and #7).
 *
 * Scans every LLM-generated explanation (English and Urdu) for banned patterns:
 *   1. Direct medical diagnoses ("you have diabetes", "you are anemic")
 *   2. Medication / drug dosage recommendations ("take 500 mg metformin")
 *   3. Treatment start/stop directives ("you should stop taking", "increase your dose")
 *
 * If any pattern matches, the pipeline retries ONCE with a stricter safety prompt,
 * and if it still fails, falls back to the guaranteed-safe generic messages below.
 */

export interface SafetyCheckResult {
  safe: boolean;
  violations: string[];
}

interface BannedRule {
  label: string;
  pattern: RegExp;
}

const BANNED_RULES: BannedRule[] = [
  // 1. Direct diagnosis phrases (English)
  {
    label: "diagnosis_phrase_en",
    pattern:
      /\b(you have|you('re| are) suffering from|you('re| are) (diabetic|anemic|anaemic|hypothyroid|hyperthyroid|hypertensive)|this (confirms|proves|means) (that )?you have|diagnosed with|your diagnosis is|you definitely have|you likely have)\b/i,
  },
  // 2. Stop / start / change medication directives (English)
  {
    label: "medication_directive_en",
    pattern:
      /\b(you should (stop|start|begin|discontinue|increase|decrease|adjust|change) (taking|using|your)|stop taking (your )?|discontinue your|start taking|increase your dose|decrease your dose|adjust your dose|double your dose|prescribe you|i recommend (taking|starting|stopping))\b/i,
  },
  // 3. Explicit drug dosages (e.g. "500 mg", "10mg", "2000 IU daily", "2 tablets daily")
  {
    label: "dosage_pattern_en",
    pattern:
      /\b(\d+(\.\d+)?\s*(mg|mcg|iu|ml|units?)\s*(daily|once|twice|per day|a day|of\s+[a-z]+)|(take|use|inject)\s+\d+(\.\d+)?\s*(mg|mcg|iu|tablets?|capsules?|pills?|units?))\b/i,
  },
  // 4. Named prescription drugs paired with treatment verbs
  {
    label: "drug_recommendation_en",
    pattern:
      /\b(take|start|use|try|buy|need)\s+(metformin|insulin|atorvastatin|rosuvastatin|levothyroxine|thyroxine|glimepiride|losartan|amlodipine|amoxicillin|azithromycin|prednisone|aspirin|warfarin)\b/i,
  },
  // 5. Direct diagnosis phrases (Urdu)
  {
    label: "diagnosis_phrase_ur",
    pattern:
      /(آپ کو (ذیابیطس|شوگر|خون کی کمی|انیمیا|تھائیرائیڈ|جگر کی بیماری|گردے کی بیماری) ہے|آپ (ذیابیطس|شوگر) کے مریض ہیں|یہ ثابت کرتا ہے کہ آپ کو)/,
  },
  // 6. Medication / dosage directives (Urdu)
  {
    label: "medication_directive_ur",
    pattern:
      /(دوا (بند کر دیں|شروع کریں|بدل دیں)|گولی (کھائیں|بند کر دیں|شروع کریں)|خوراک (بڑھائیں|کم کریں)|ملی گرام (روزانہ|لیں|کھائیں))/,
  },
];

/**
 * Checks a single text string for banned diagnostic or treatment content.
 */
export function checkTextSafety(text: string): SafetyCheckResult {
  if (!text || !text.trim()) {
    return { safe: true, violations: [] };
  }

  const violations: string[] = [];
  for (const rule of BANNED_RULES) {
    if (rule.pattern.test(text)) {
      violations.push(rule.label);
    }
  }

  return {
    safe: violations.length === 0,
    violations,
  };
}

/**
 * Checks an entire structured AI explanation object (summary, per-test explanations,
 * doctor questions, and any Urdu translations) in one pass.
 */
export function checkExplanationPayloadSafety(payload: {
  summary?: string;
  summaryUr?: string;
  questions?: string[];
  questionsUr?: string[];
  explanations?: Array<{ explanation?: string; explanationUr?: string }>;
}): SafetyCheckResult {
  const texts: string[] = [];

  if (payload.summary) texts.push(payload.summary);
  if (payload.summaryUr) texts.push(payload.summaryUr);
  if (payload.questions) texts.push(...payload.questions);
  if (payload.questionsUr) texts.push(...payload.questionsUr);
  if (payload.explanations) {
    for (const item of payload.explanations) {
      if (item.explanation) texts.push(item.explanation);
      if (item.explanationUr) texts.push(item.explanationUr);
    }
  }

  const allViolations = new Set<string>();
  for (const text of texts) {
    const result = checkTextSafety(text);
    for (const v of result.violations) {
      allViolations.add(v);
    }
  }

  return {
    safe: allViolations.size === 0,
    violations: Array.from(allViolations),
  };
}

// Guaranteed-safe fallback texts used ONLY if the LLM fails safety twice
export const SAFE_FALLBACK_SUMMARY_EN =
  "Your confirmed lab values have been compared against the reference ranges printed on your report. Please review any out-of-range values with your doctor, who can interpret them alongside your full medical history.";

export const SAFE_FALLBACK_SUMMARY_UR =
  "آپ کے تصدیق شدہ لیب ٹیسٹ کے نتائج کا موازنہ رپورٹ پر پرنٹ شدہ ریفرنس رینج سے کیا گیا ہے۔ رینج سے باہر کسی بھی نتیجے کے بارے میں اپنے ڈاکٹر سے مشورہ کریں۔";

export const SAFE_FALLBACK_EXPLANATION_EN =
  "This test value is outside the reference range printed on your report. Lab results can vary for many general reasons, including hydration, diet, recent activity, or routine health factors. Please discuss this result with your doctor.";

export const SAFE_FALLBACK_EXPLANATION_UR =
  "یہ نتیجہ آپ کی رپورٹ پر پرنٹ شدہ ریفرنس رینج سے باہر ہے۔ لیب کے نتائج کئی عمومی وجوہات کی بنا پر مختلف ہو سکتے ہیں۔ براہِ کرم اس بارے میں اپنے ڈاکٹر سے بات کریں۔";

export const SAFE_FALLBACK_QUESTIONS_EN = [
  "Which of the out-of-range values on this report matter most for my overall health?",
  "Could temporary factors like fasting, hydration, or recent illness affect any of these numbers?",
  "Do any of these tests need to be repeated to confirm the result?",
  "Are there any additional routine tests you recommend before our next visit?",
  "How often should I track these values over time?",
];
