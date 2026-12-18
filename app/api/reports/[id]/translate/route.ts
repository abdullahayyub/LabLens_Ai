import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Report } from "@/models/Report";
import { Result } from "@/models/Result";
import { generateSafeUrduTranslation } from "@/lib/explainService";

export const maxDuration = 60;

type RouteContext = { params: Promise<{ id: string }> };

/**
 * POST /api/reports/:id/translate
 * Generates safety-checked Urdu translations for a saved report on demand,
 * and caches them in MongoDB so future Urdu toggles load instantly with zero AI calls.
 */
export async function POST(_request: Request, context: RouteContext) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }

    await connectDB();

    const report = await Report.findOne({ _id: id, userId: user.id });
    if (!report) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }

    const results = await Result.find({ reportId: report._id, userId: user.id });

    // Return cached Urdu immediately if already generated
    const hasCachedUrdu =
      Boolean(report.summaryUr) &&
      (report.questionsUr?.length ?? 0) > 0 &&
      results.every((r) => Boolean(r.explanationUr));

    if (hasCachedUrdu) {
      const explanationsUrByKey: Record<string, string> = {};
      for (const r of results) {
        explanationsUrByKey[r.testKey] = r.explanationUr;
      }
      return NextResponse.json({
        summaryUr: report.summaryUr,
        questionsUr: report.questionsUr,
        explanationsUrByKey,
        cached: true,
      });
    }

    const translated = await generateSafeUrduTranslation({
      summary: report.summary,
      questions: report.questions,
      explanations: results.map((r) => ({
        testKey: r.testKey,
        displayName: r.displayName,
        explanation: r.explanation,
      })),
    });

    // Cache on Report and each Result in MongoDB
    report.summaryUr = translated.summaryUr;
    report.questionsUr = translated.questionsUr;
    await report.save();

    await Promise.all(
      results.map(async (r) => {
        const ur = translated.explanationsUrByKey[r.testKey];
        if (ur) {
          r.explanationUr = ur;
          await r.save();
        }
      })
    );

    return NextResponse.json({
      summaryUr: translated.summaryUr,
      questionsUr: translated.questionsUr,
      explanationsUrByKey: translated.explanationsUrByKey,
      cached: false,
    });
  } catch (err) {
    console.error(
      "POST /api/reports/[id]/translate error:",
      err instanceof Error ? err.message : err
    );
    return NextResponse.json(
      { error: "Unable to generate Urdu explanations right now. Please try again." },
      { status: 502 }
    );
  }
}
