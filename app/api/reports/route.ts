import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { createReportSchema } from "@/lib/validators";
import { getDailyUsage, incrementDailyUsage } from "@/lib/usage";
import { computeFlag, evaluateReportCriticality } from "@/lib/flags";
import { normalizeUnit, resolveTestKey } from "@/lib/testAliases";
import { computeTrend } from "@/lib/trends";
import { getAiModelName } from "@/lib/ai";
import { EXTRACTION_PROMPT_VERSION } from "@/lib/prompts";
import { generateSafeExplanations } from "@/lib/explainService";
import { Person } from "@/models/Person";
import { Report } from "@/models/Report";
import { Result } from "@/models/Result";

// Maximum function duration allowed on Vercel Hobby plan
export const maxDuration = 60;

/**
 * GET /api/reports
 * Returns paginated report history strictly scoped to the logged-in user.
 * Supports query params: page, limit, search (labName), from, to, personId.
 */
export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
    const limit = Math.min(25, Math.max(1, Number(searchParams.get("limit") ?? "10") || 10));
    const search = (searchParams.get("search") ?? "").trim();
    const from = (searchParams.get("from") ?? "").trim();
    const to = (searchParams.get("to") ?? "").trim();
    const personId = (searchParams.get("personId") ?? "").trim();

    await connectDB();

    const filter: Record<string, unknown> = { userId: user.id };

    if (personId && mongoose.isValidObjectId(personId)) {
      filter.personId = personId;
    }

    if (search) {
      // Escape regex special characters safely to avoid ReDoS
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.labName = { $regex: escaped, $options: "i" };
    }

    if (from || to) {
      const dateQuery: Record<string, Date> = {};
      if (from) {
        const d = new Date(from);
        if (!Number.isNaN(d.getTime())) dateQuery.$gte = d;
      }
      if (to) {
        const d = new Date(to);
        if (!Number.isNaN(d.getTime())) {
          d.setHours(23, 59, 59, 999);
          dateQuery.$lte = d;
        }
      }
      if (Object.keys(dateQuery).length > 0) {
        filter.reportDate = dateQuery;
      }
    }

    const [reports, total, persons] = await Promise.all([
      Report.find(filter)
        .sort({ reportDate: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Report.countDocuments(filter),
      Person.find({ userId: user.id }).lean(),
    ]);

    const personMap = new Map(persons.map((p) => [p._id.toString(), p.label]));
    const reportIds = reports.map((r) => r._id);

    // Count total & flagged tests per report in one aggregate query
    const countsAgg = await Result.aggregate([
      { $match: { reportId: { $in: reportIds }, userId: new mongoose.Types.ObjectId(user.id) } },
      {
        $group: {
          _id: "$reportId",
          totalTests: { $sum: 1 },
          flaggedTests: {
            $sum: {
              $cond: [{ $in: ["$flag", ["low", "high"]] }, 1, 0],
            },
          },
        },
      },
    ]);

    const countsMap = new Map<string, { totalTests: number; flaggedTests: number }>(
      countsAgg.map((c) => [
        c._id.toString(),
        { totalTests: c.totalTests, flaggedTests: c.flaggedTests },
      ])
    );

    return NextResponse.json({
      reports: reports.map((r) => {
        const id = r._id.toString();
        const counts = countsMap.get(id) ?? { totalTests: 0, flaggedTests: 0 };
        return {
          id,
          personId: r.personId.toString(),
          personLabel: personMap.get(r.personId.toString()) ?? "Me",
          reportDate: r.reportDate.toISOString(),
          labName: r.labName,
          summary: r.summary,
          criticalBanner: r.criticalBanner,
          totalTests: counts.totalTests,
          flaggedTests: counts.flaggedTests,
          createdAt: r.createdAt.toISOString(),
        };
      }),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    console.error("GET /api/reports error:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Unable to load your report history right now." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/reports
 *
 * AI Pipeline Steps 7–10:
 *   - Validate confirmed table with Zod
 *   - Check daily quota
 *   - Compute deterministic Low/Normal/High/No-Range flags + Critical Banner (lib/flags.ts)
 *   - Compute history-aware trends against previous reports with matching units (lib/trends.ts)
 *   - Run AI Call 2 for plain-language explanations + doctor questions + safety scan
 *   - Persist Report + Result[] and increment daily usage counter
 */
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = createReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid lab report data" },
        { status: 400 }
      );
    }

    await connectDB();

    // Enforce daily quota before AI Call 2
    const usage = await getDailyUsage(user.id);
    if (usage.remaining <= 0) {
      return NextResponse.json(
        {
          error: `Daily limit of ${usage.limit} reports reached. Please try again tomorrow.`,
        },
        { status: 429 }
      );
    }

    // Verify ownership of chosen person profile (or default to "Me")
    let person =
      parsed.data.personId && mongoose.isValidObjectId(parsed.data.personId)
        ? await Person.findOne({ _id: parsed.data.personId, userId: user.id })
        : null;

    if (!person) {
      person = await Person.findOne({ userId: user.id }).sort({ isDefault: -1, createdAt: 1 });
    }
    if (!person) {
      person = await Person.create({ userId: user.id, label: "Me", isDefault: true });
    }

    const reportDate = new Date(parsed.data.reportDate);
    if (Number.isNaN(reportDate.getTime())) {
      return NextResponse.json(
        { error: "Please provide a valid report date." },
        { status: 400 }
      );
    }

    // Step 7 & 9: Deterministic flags + previous-report trend computation
    const computedRows = await Promise.all(
      parsed.data.tests.map(async (row) => {
        const testKey = resolveTestKey(row.displayName);
        const unit = normalizeUnit(row.unit);
        const flagEval = computeFlag(
          row.value,
          row.refLow,
          row.refHigh,
          row.printedCritical
        );

        // Fetch most recent earlier reading for the SAME person and canonical testKey
        const previous = await Result.findOne({
          userId: user.id,
          personId: person!._id,
          testKey,
          reportDate: { $lt: reportDate },
        })
          .sort({ reportDate: -1 })
          .select("value unit")
          .lean();

        const trendEval = computeTrend(
          row.value,
          unit,
          previous?.value ?? null,
          previous?.unit ?? null
        );

        return {
          testKey,
          displayName: row.displayName,
          value: row.value,
          unit,
          refLow: row.refLow ?? null,
          refHigh: row.refHigh ?? null,
          rawRangeText: row.rawRangeText ?? "",
          flag: flagEval.flag,
          isCritical: flagEval.isCritical,
          criticalReason: flagEval.criticalReason,
          trend: trendEval.trend,
          previousValue: trendEval.previousValue,
        };
      })
    );

    const criticality = evaluateReportCriticality(computedRows);

    // Step 8: AI Call 2 (sanitized non-PII payload -> Zod + Safety Check)
    const includeUrdu = user.language === "ur";
    const explanationResult = await generateSafeExplanations(
      computedRows.map((r) => ({
        testKey: r.testKey,
        displayName: r.displayName,
        value: r.value,
        unit: r.unit,
        refLow: r.refLow,
        refHigh: r.refHigh,
        flag: r.flag,
        trend: r.trend,
        previousValue: r.previousValue,
      })),
      includeUrdu
    );

    // Step 10: Persist Report + Results + increment daily usage
    const report = await Report.create({
      userId: user.id,
      personId: person._id,
      reportDate,
      labName: parsed.data.labName,
      status: "explained",
      summary: explanationResult.summary,
      summaryUr: explanationResult.summaryUr,
      questions: explanationResult.questions,
      questionsUr: explanationResult.questionsUr,
      criticalBanner: criticality.criticalBanner,
      criticalReasons: criticality.criticalReasons,
      modelName: getAiModelName(),
      promptVersion: EXTRACTION_PROMPT_VERSION,
      fieldsCorrectedCount: parsed.data.fieldsCorrectedCount,
      totalFields: parsed.data.totalFields,
    });

    await Result.insertMany(
      computedRows.map((row) => {
        const exp = explanationResult.explanationsByKey[row.testKey];
        return {
          reportId: report._id,
          userId: user.id,
          personId: person!._id,
          testKey: row.testKey,
          displayName: row.displayName,
          value: row.value,
          unit: row.unit,
          refLow: row.refLow,
          refHigh: row.refHigh,
          rawRangeText: row.rawRangeText,
          flag: row.flag,
          isCritical: row.isCritical,
          trend: row.trend,
          previousValue: row.previousValue,
          explanation:
            exp?.en ||
            (row.flag === "no_range"
              ? "No reference range was printed on your report, so this value was not flagged. Please discuss it with your doctor."
              : row.flag === "normal"
                ? "This value is within the reference range printed on your report."
                : "This value is outside the printed reference range. Please discuss it with your doctor."),
          explanationUr: exp?.ur ?? "",
          reportDate,
        };
      })
    );

    await incrementDailyUsage(user.id);

    return NextResponse.json(
      {
        id: report._id.toString(),
        criticalBanner: criticality.criticalBanner,
        usedFallback: explanationResult.usedFallback,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/reports error:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Unable to save and explain your report right now. Please try again." },
      { status: 500 }
    );
  }
}
