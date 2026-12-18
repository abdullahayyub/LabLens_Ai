/**
 * Idempotent database seed script for LabLens AI.
 *
 * Creates a demo evaluator account (`demo@lablens.pk` / `LabLensDemo123!`)
 * with 3 purely SYNTHETIC lab reports across 3 dates so history, flags,
 * trend charts, and dashboard metrics can be verified immediately.
 *
 * NEVER uses real patient data.
 * Run with: `npm run seed`
 */
import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { User } from "../models/User";
import { Person } from "../models/Person";
import { Report } from "../models/Report";
import { Result } from "../models/Result";
import { Feedback } from "../models/Feedback";

// Lightweight .env.local loader so `tsx scripts/seed.ts` works outside Next.js
function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim();
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

const DEMO_EMAIL = "demo@lablens.pk";
const DEMO_PASSWORD = "LabLensDemo123!";

async function seed() {
  loadEnvLocal();

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("ERROR: MONGODB_URI is not set in .env.local");
    process.exit(1);
  }

  await mongoose.connect(uri, { bufferCommands: false });
  console.log("Connected to MongoDB (lablens).");

  // 1. Upsert demo user cleanly
  let user = await User.findOne({ email: DEMO_EMAIL });
  if (!user) {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
    user = await User.create({
      name: "Demo Evaluator",
      email: DEMO_EMAIL,
      passwordHash,
      language: "en",
    });
    console.log(`Created demo user: ${DEMO_EMAIL}`);
  } else {
    console.log(`Demo user already exists: ${DEMO_EMAIL}`);
  }

  // 2. Ensure default "Me" person profile exists
  let person = await Person.findOne({ userId: user._id, isDefault: true });
  if (!person) {
    person = await Person.create({
      userId: user._id,
      label: "Me",
      isDefault: true,
    });
  }

  // 3. Skip inserting duplicate synthetic reports if already seeded
  const existingReports = await Report.countDocuments({ userId: user._id });
  if (existingReports > 0) {
    console.log(`Demo user already has ${existingReports} report(s). Skipping sample insert.`);
    await mongoose.disconnect();
    return;
  }

  // 4. Insert 3 purely synthetic reports across 3 months (for trend chart verification)
  const syntheticReports = [
    {
      reportDate: new Date("2026-07-10T09:00:00Z"),
      labName: "Synthetic Diagnostics Lab (Sample)",
      summary:
        "Most blood count markers are within the printed reference range, while HbA1c and Vitamin D are outside the printed ranges and worth discussing with your doctor.",
      summaryUr:
        "زیادہ تر بلڈ ٹیسٹ نارمل رینج میں ہیں، جبکہ HbA1c اور وٹامن ڈی رپورٹ کی رینج سے باہر ہیں جن پر ڈاکٹر سے مشورہ کرنا مفید ہے۔",
      questions: [
        "My HbA1c is above the printed reference range — what follow-up test or lifestyle steps should we discuss?",
        "My Vitamin D level is below the printed range — do you recommend rechecking it after a few months?",
        "Are my hemoglobin and blood counts in a healthy range for my age?",
        "How often should I repeat these baseline tests?",
        "Should I fast before my next follow-up blood work?",
      ],
      criticalBanner: false,
      fieldsCorrectedCount: 1,
      totalFields: 20,
      results: [
        {
          testKey: "hemoglobin",
          displayName: "Hemoglobin (Hb)",
          value: 13.8,
          unit: "g/dL",
          refLow: 13.0,
          refHigh: 17.0,
          rawRangeText: "13.0 - 17.0",
          flag: "normal" as const,
          trend: "first" as const,
          previousValue: null,
          explanation: "Hemoglobin carries oxygen in red blood cells and is within the range printed on your report.",
        },
        {
          testKey: "hba1c",
          displayName: "HbA1c",
          value: 6.8,
          unit: "%",
          refLow: 4.0,
          refHigh: 5.6,
          rawRangeText: "4.0 - 5.6",
          flag: "high" as const,
          trend: "first" as const,
          previousValue: null,
          explanation:
            "HbA1c reflects average blood sugar over the past 2 to 3 months. This value is above the printed range; common non-specific factors include dietary habits, activity levels, and blood sugar regulation. Discuss this result with your doctor.",
        },
        {
          testKey: "vitamin_d",
          displayName: "Vitamin D (25-OH)",
          value: 18.5,
          unit: "ng/mL",
          refLow: 30.0,
          refHigh: 100.0,
          rawRangeText: "30.0 - 100.0",
          flag: "low" as const,
          trend: "first" as const,
          previousValue: null,
          explanation:
            "Vitamin D supports bone and immune health. This value is below the printed range, which is commonly linked with limited sunlight exposure or dietary intake. Consider discussing next steps with your doctor.",
        },
        {
          testKey: "ldl_cholesterol",
          displayName: "LDL Cholesterol",
          value: 142,
          unit: "mg/dL",
          refLow: 0,
          refHigh: 130,
          rawRangeText: "< 130",
          flag: "high" as const,
          trend: "first" as const,
          previousValue: null,
          explanation:
            "LDL is a type of cholesterol carried in the blood. Your value is above the printed range; diet, genetics, and physical activity can all affect it. Ask your doctor how it fits your overall health picture.",
        },
      ],
    },
    {
      reportDate: new Date("2026-09-15T09:00:00Z"),
      labName: "Synthetic Diagnostics Lab (Sample)",
      summary:
        "Compared with your earlier report, Vitamin D has moved upward toward the printed range while HbA1c remains slightly above the printed range.",
      summaryUr:
        "پچھلی رپورٹ کے مقابلے میں وٹامن ڈی بہتر ہوا ہے، جبکہ HbA1c اب بھی پرنٹ شدہ رینج سے کچھ زیادہ ہے۔",
      questions: [
        "My HbA1c moved from 6.8% to 6.3% — what target range makes sense for me?",
        "Vitamin D rose from 18.5 to 26.0 ng/mL — when should we retest?",
        "Is my LDL trend heading in the right direction?",
        "Are there any additional routine tests you recommend at my next visit?",
        "What daily habits make the biggest difference for these markers?",
      ],
      criticalBanner: false,
      fieldsCorrectedCount: 0,
      totalFields: 20,
      results: [
        {
          testKey: "hemoglobin",
          displayName: "Hemoglobin (Hb)",
          value: 14.0,
          unit: "g/dL",
          refLow: 13.0,
          refHigh: 17.0,
          rawRangeText: "13.0 - 17.0",
          flag: "normal" as const,
          trend: "stable" as const,
          previousValue: 13.8,
          explanation: "Hemoglobin remains comfortably inside the printed reference range.",
        },
        {
          testKey: "hba1c",
          displayName: "HbA1c",
          value: 6.3,
          unit: "%",
          refLow: 4.0,
          refHigh: 5.6,
          rawRangeText: "4.0 - 5.6",
          flag: "high" as const,
          trend: "falling" as const,
          previousValue: 6.8,
          explanation:
            "HbA1c measures 2 to 3 month average blood sugar. Although lower than your prior value of 6.8%, it is still above the printed range. Review this trend with your doctor.",
        },
        {
          testKey: "vitamin_d",
          displayName: "Vitamin D (25-OH)",
          value: 26.0,
          unit: "ng/mL",
          refLow: 30.0,
          refHigh: 100.0,
          rawRangeText: "30.0 - 100.0",
          flag: "low" as const,
          trend: "rising" as const,
          previousValue: 18.5,
          explanation:
            "Vitamin D has increased compared with your earlier reading (18.5 ng/mL), though it remains slightly below the printed range. Discuss ongoing follow-up with your doctor.",
        },
        {
          testKey: "ldl_cholesterol",
          displayName: "LDL Cholesterol",
          value: 128,
          unit: "mg/dL",
          refLow: 0,
          refHigh: 130,
          rawRangeText: "< 130",
          flag: "normal" as const,
          trend: "falling" as const,
          previousValue: 142,
          explanation: "LDL cholesterol is now within the range printed on your report.",
        },
      ],
    },
    {
      reportDate: new Date("2026-11-20T09:00:00Z"),
      labName: "City Care Synthetic Lab (Sample)",
      summary:
        "Vitamin D, Hemoglobin, and LDL cholesterol are within the printed reference ranges, while HbA1c is mildly above the printed upper bound.",
      summaryUr:
        "وٹامن ڈی، ہیموگلوبن اور LDL کولیسٹرول پرنٹ شدہ رینج کے اندر ہیں، جبکہ HbA1c رینج سے معمولی زیادہ ہے۔",
      questions: [
        "My HbA1c is 5.9% now — how frequently should I keep checking it?",
        "Vitamin D is now within the printed range at 34.2 ng/mL — what helps maintain it?",
        "Do my lipid and blood count numbers look stable overall?",
        "Should we check fasting blood glucose alongside HbA1c next time?",
        "Are there any other preventive checks recommended for me?",
      ],
      criticalBanner: false,
      fieldsCorrectedCount: 0,
      totalFields: 20,
      results: [
        {
          testKey: "hemoglobin",
          displayName: "Hemoglobin (Hb)",
          value: 14.2,
          unit: "g/dL",
          refLow: 13.0,
          refHigh: 17.0,
          rawRangeText: "13.0 - 17.0",
          flag: "normal" as const,
          trend: "stable" as const,
          previousValue: 14.0,
          explanation: "Hemoglobin is within the printed reference range.",
        },
        {
          testKey: "hba1c",
          displayName: "HbA1c",
          value: 5.9,
          unit: "%",
          refLow: 4.0,
          refHigh: 5.6,
          rawRangeText: "4.0 - 5.6",
          flag: "high" as const,
          trend: "falling" as const,
          previousValue: 6.3,
          explanation:
            "HbA1c measures average blood sugar over recent months. It is slightly above the printed range and lower than the previous reading of 6.3%. Please review it with your doctor.",
        },
        {
          testKey: "vitamin_d",
          displayName: "Vitamin D (25-OH)",
          value: 34.2,
          unit: "ng/mL",
          refLow: 30.0,
          refHigh: 100.0,
          rawRangeText: "30.0 - 100.0",
          flag: "normal" as const,
          trend: "rising" as const,
          previousValue: 26.0,
          explanation: "Vitamin D is now within the printed reference range.",
        },
        {
          testKey: "ldl_cholesterol",
          displayName: "LDL Cholesterol",
          value: 118,
          unit: "mg/dL",
          refLow: 0,
          refHigh: 130,
          rawRangeText: "< 130",
          flag: "normal" as const,
          trend: "falling" as const,
          previousValue: 128,
          explanation: "LDL cholesterol is within the printed reference range.",
        },
      ],
    },
  ];

  let lastReportId: mongoose.Types.ObjectId | null = null;

  for (const rep of syntheticReports) {
    const createdReport = await Report.create({
      userId: user._id,
      personId: person._id,
      reportDate: rep.reportDate,
      labName: rep.labName,
      status: "explained",
      summary: rep.summary,
      summaryUr: rep.summaryUr,
      questions: rep.questions,
      criticalBanner: rep.criticalBanner,
      modelName: "seed-synthetic",
      promptVersion: "v2",
      fieldsCorrectedCount: rep.fieldsCorrectedCount,
      totalFields: rep.totalFields,
    });

    lastReportId = createdReport._id;

    await Result.insertMany(
      rep.results.map((r) => ({
        ...r,
        reportId: createdReport._id,
        userId: user._id,
        personId: person._id,
        isCritical: false,
        explanationUr: "",
        reportDate: rep.reportDate,
      }))
    );
  }

  if (lastReportId) {
    await Feedback.create({
      reportId: lastReportId,
      userId: user._id,
      helpful: true,
      extractionCorrect: true,
      comment: "Clear plain-language summary and helpful questions.",
    });
  }

  console.log("Seeded 3 synthetic reports, 12 results, and 1 feedback entry.");
  console.log(`Test credentials -> Email: ${DEMO_EMAIL} | Password: ${DEMO_PASSWORD}`);

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
