import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Report } from "@/models/Report";
import { Result } from "@/models/Result";
import { Feedback } from "@/models/Feedback";
import { Person } from "@/models/Person";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * GET /api/reports/:id
 * Returns one report + its results + user feedback ONLY if it belongs to the logged-in user.
 * Returns 404 for both nonexistent IDs and another user's ID (no cross-user data leakage).
 */
export async function GET(_request: Request, context: RouteContext) {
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

    const report = await Report.findOne({ _id: id, userId: user.id }).lean();
    if (!report) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }

    const [results, feedback, person] = await Promise.all([
      Result.find({ reportId: report._id, userId: user.id }).lean(),
      Feedback.findOne({ reportId: report._id, userId: user.id }).lean(),
      Person.findOne({ _id: report.personId, userId: user.id }).lean(),
    ]);

    return NextResponse.json({
      report: {
        id: report._id.toString(),
        personId: report.personId.toString(),
        personLabel: person?.label ?? "Me",
        reportDate: report.reportDate.toISOString(),
        labName: report.labName,
        summary: report.summary,
        summaryUr: report.summaryUr,
        questions: report.questions,
        questionsUr: report.questionsUr ?? [],
        criticalBanner: report.criticalBanner,
        criticalReasons: report.criticalReasons ?? [],
        modelName: report.modelName,
        fieldsCorrectedCount: report.fieldsCorrectedCount,
        totalFields: report.totalFields,
        createdAt: report.createdAt.toISOString(),
      },
      results: results.map((r) => ({
        id: r._id.toString(),
        testKey: r.testKey,
        displayName: r.displayName,
        value: r.value,
        unit: r.unit,
        refLow: r.refLow,
        refHigh: r.refHigh,
        rawRangeText: r.rawRangeText,
        flag: r.flag,
        isCritical: r.isCritical,
        trend: r.trend,
        previousValue: r.previousValue,
        explanation: r.explanation,
        explanationUr: r.explanationUr,
      })),
      feedback: feedback
        ? {
            helpful: feedback.helpful,
            extractionCorrect: feedback.extractionCorrect,
            comment: feedback.comment,
          }
        : null,
    });
  } catch (err) {
    console.error("GET /api/reports/[id] error:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Unable to load this report right now." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/reports/:id
 * Permanently deletes a single report and all of its results & feedback,
 * strictly verifying ownership (`userId: user.id`).
 */
export async function DELETE(_request: Request, context: RouteContext) {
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

    const deleted = await Report.findOneAndDelete({ _id: id, userId: user.id });
    if (!deleted) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }

    await Promise.all([
      Result.deleteMany({ reportId: deleted._id, userId: user.id }),
      Feedback.deleteMany({ reportId: deleted._id, userId: user.id }),
    ]);

    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    console.error("DELETE /api/reports/[id] error:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Unable to delete this report right now." },
      { status: 500 }
    );
  }
}
