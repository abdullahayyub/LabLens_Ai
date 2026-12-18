import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getDailyUsage } from "@/lib/usage";
import { Report } from "@/models/Report";
import { Result } from "@/models/Result";
import { Feedback } from "@/models/Feedback";
import { Person } from "@/models/Person";

/**
 * GET /api/dashboard/stats
 * Aggregates real user-scoped metrics from MongoDB:
 *   - total reports, latest report summary & flagged count
 *   - most frequently flagged tests
 *   - real-world extraction accuracy measured from confirmation edits
 *   - user feedback summary & daily upload allowance
 */
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in" }, { status: 401 });
    }

    await connectDB();
    const userObjectId = new mongoose.Types.ObjectId(user.id);

    const [
      totalReports,
      latestReport,
      mostFlaggedAgg,
      editAccuracyAgg,
      feedbackAgg,
      personCount,
      usage,
    ] = await Promise.all([
      Report.countDocuments({ userId: user.id }),
      Report.findOne({ userId: user.id })
        .sort({ reportDate: -1, createdAt: -1 })
        .lean(),
      Result.aggregate([
        {
          $match: {
            userId: userObjectId,
            flag: { $in: ["low", "high"] },
          },
        },
        { $sort: { reportDate: -1 } },
        {
          $group: {
            _id: "$testKey",
            displayName: { $first: "$displayName" },
            flaggedCount: { $sum: 1 },
            lastFlag: { $first: "$flag" },
          },
        },
        { $sort: { flaggedCount: -1, displayName: 1 } },
        { $limit: 5 },
      ]),
      Report.aggregate([
        { $match: { userId: userObjectId, totalFields: { $gt: 0 } } },
        {
          $group: {
            _id: null,
            totalFields: { $sum: "$totalFields" },
            fieldsCorrected: { $sum: "$fieldsCorrectedCount" },
          },
        },
      ]),
      Feedback.aggregate([
        { $match: { userId: userObjectId } },
        {
          $group: {
            _id: null,
            totalFeedback: { $sum: 1 },
            helpfulCount: { $sum: { $cond: ["$helpful", 1, 0] } },
            extractionCorrectCount: {
              $sum: { $cond: ["$extractionCorrect", 1, 0] },
            },
          },
        },
      ]),
      Person.countDocuments({ userId: user.id }),
      getDailyUsage(user.id),
    ]);

    let latestReportData = null;
    if (latestReport) {
      const [latestTotalTests, latestFlaggedTests] = await Promise.all([
        Result.countDocuments({ reportId: latestReport._id, userId: user.id }),
        Result.countDocuments({
          reportId: latestReport._id,
          userId: user.id,
          flag: { $in: ["low", "high"] },
        }),
      ]);

      latestReportData = {
        id: latestReport._id.toString(),
        labName: latestReport.labName || "Lab Report",
        reportDate: latestReport.reportDate.toISOString(),
        summary: latestReport.summary,
        criticalBanner: Boolean(latestReport.criticalBanner),
        totalTests: latestTotalTests,
        flaggedTests: latestFlaggedTests,
      };
    }

    const editStats = editAccuracyAgg[0] ?? {
      totalFields: 0,
      fieldsCorrected: 0,
    };
    const accuracyPercent =
      editStats.totalFields > 0
        ? Math.max(
            0,
            Math.round(
              ((editStats.totalFields - editStats.fieldsCorrected) /
                editStats.totalFields) *
                1000
            ) / 10
          )
        : null;

    const fb = feedbackAgg[0] ?? {
      totalFeedback: 0,
      helpfulCount: 0,
      extractionCorrectCount: 0,
    };

    return NextResponse.json({
      totalReports,
      personCount,
      latestReport: latestReportData,
      mostFrequentlyFlagged: mostFlaggedAgg.map((item) => ({
        testKey: item._id as string,
        displayName: item.displayName as string,
        flaggedCount: item.flaggedCount as number,
        lastFlag: item.lastFlag as "low" | "high",
      })),
      extractionAccuracy: {
        totalFields: editStats.totalFields as number,
        fieldsCorrected: editStats.fieldsCorrected as number,
        accuracyPercent,
      },
      feedbackSummary: {
        totalFeedback: fb.totalFeedback as number,
        helpfulCount: fb.helpfulCount as number,
        extractionCorrectCount: fb.extractionCorrectCount as number,
        helpfulRatePercent:
          fb.totalFeedback > 0
            ? Math.round((fb.helpfulCount / fb.totalFeedback) * 100)
            : null,
        extractionCorrectRatePercent:
          fb.totalFeedback > 0
            ? Math.round((fb.extractionCorrectCount / fb.totalFeedback) * 100)
            : null,
      },
      usage,
    });
  } catch (err) {
    console.error(
      "GET /api/dashboard/stats error:",
      err instanceof Error ? err.message : err
    );
    return NextResponse.json(
      { error: "Unable to load dashboard analytics right now." },
      { status: 500 }
    );
  }
}
