import { notFound, redirect } from "next/navigation";
import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Report } from "@/models/Report";
import { Result } from "@/models/Result";
import { Feedback } from "@/models/Feedback";
import { Person } from "@/models/Person";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ReportDetailView } from "@/components/ReportDetailView";

type PageProps = { params: Promise<{ id: string }> };

export const metadata = {
  title: "Lab Report Explanation — LabLens AI",
};

export default async function ReportDetailPage({ params }: PageProps) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    notFound();
  }

  await connectDB();

  // Strictly scoped to userId so User B cannot view User A's report by ID
  const report = await Report.findOne({ _id: id, userId: user.id }).lean();
  if (!report) {
    notFound();
  }

  const [results, feedback, person] = await Promise.all([
    Result.find({ reportId: report._id, userId: user.id }).lean(),
    Feedback.findOne({ reportId: report._id, userId: user.id }).lean(),
    Person.findOne({ _id: report.personId, userId: user.id }).lean(),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <ReportDetailView
          initialLanguage={user.language}
          report={{
            id: report._id.toString(),
            personId: report.personId.toString(),
            personLabel: person?.label ?? "Me",
            reportDate: report.reportDate.toISOString(),
            labName: report.labName,
            summary: report.summary,
            summaryUr: report.summaryUr ?? "",
            questions: report.questions ?? [],
            questionsUr: report.questionsUr ?? [],
            criticalBanner: Boolean(report.criticalBanner),
            criticalReasons: report.criticalReasons ?? [],
            modelName: report.modelName ?? "",
            fieldsCorrectedCount: report.fieldsCorrectedCount ?? 0,
            totalFields: report.totalFields ?? 0,
          }}
          results={results.map((r) => ({
            id: r._id.toString(),
            testKey: r.testKey,
            displayName: r.displayName,
            value: r.value,
            unit: r.unit,
            refLow: r.refLow ?? null,
            refHigh: r.refHigh ?? null,
            rawRangeText: r.rawRangeText ?? "",
            flag: r.flag as "low" | "normal" | "high" | "no_range",
            isCritical: Boolean(r.isCritical),
            trend: r.trend as
              | "rising"
              | "falling"
              | "stable"
              | "first"
              | "unit_mismatch",
            previousValue: r.previousValue ?? null,
            explanation: r.explanation,
            explanationUr: r.explanationUr ?? "",
          }))}
          initialFeedback={
            feedback
              ? {
                  helpful: feedback.helpful,
                  extractionCorrect: feedback.extractionCorrect,
                  comment: feedback.comment ?? "",
                }
              : null
          }
        />
      </main>

      <SiteFooter />
    </div>
  );
}
