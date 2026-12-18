"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  Languages,
  Loader2,
  Printer,
  ThumbsDown,
  ThumbsUp,
  Trash2,
} from "lucide-react";
import {
  CRITICAL_BANNER_TEXT,
  CRITICAL_BANNER_TEXT_UR,
} from "@/lib/flags";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface ReportData {
  id: string;
  personId: string;
  personLabel: string;
  reportDate: string;
  labName: string;
  summary: string;
  summaryUr: string;
  questions: string[];
  questionsUr: string[];
  criticalBanner: boolean;
  criticalReasons: string[];
  modelName: string;
  fieldsCorrectedCount: number;
  totalFields: number;
}

interface ResultItem {
  id: string;
  testKey: string;
  displayName: string;
  value: number;
  unit: string;
  refLow: number | null;
  refHigh: number | null;
  rawRangeText: string;
  flag: "low" | "normal" | "high" | "no_range";
  isCritical: boolean;
  trend: "rising" | "falling" | "stable" | "first" | "unit_mismatch";
  previousValue: number | null;
  explanation: string;
  explanationUr: string;
}

interface FeedbackData {
  helpful: boolean;
  extractionCorrect: boolean;
  comment: string;
}

interface ReportDetailViewProps {
  initialLanguage: "en" | "ur";
  report: ReportData;
  results: ResultItem[];
  initialFeedback: FeedbackData | null;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function FlagBadge({ flag }: { flag: ResultItem["flag"] }) {
  if (flag === "high") return <Badge variant="high">High</Badge>;
  if (flag === "low") return <Badge variant="low">Low</Badge>;
  if (flag === "normal") return <Badge variant="normal">Normal</Badge>;
  return <Badge variant="neutral">No range on report</Badge>;
}

function TrendIndicator({
  trend,
  previousValue,
  unit,
}: {
  trend: ResultItem["trend"];
  previousValue: number | null;
  unit: string;
}) {
  if (trend === "rising") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700">
        <ArrowUpRight className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
        Rising (prev {previousValue} {unit})
      </span>
    );
  }
  if (trend === "falling") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700">
        <ArrowDownRight className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
        Falling (prev {previousValue} {unit})
      </span>
    );
  }
  if (trend === "stable") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
        <ArrowRight className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
        Stable (prev {previousValue} {unit})
      </span>
    );
  }
  if (trend === "unit_mismatch") {
    return (
      <span className="text-xs text-slate-500">Unit changed vs prior report</span>
    );
  }
  return <span className="text-xs text-slate-400">First reading</span>;
}

export function ReportDetailView({
  initialLanguage,
  report,
  results,
  initialFeedback,
}: ReportDetailViewProps) {
  const router = useRouter();
  const [lang, setLang] = useState<"en" | "ur">(
    initialLanguage === "ur" && Boolean(report.summaryUr) ? "ur" : "en"
  );
  const [summaryUr, setSummaryUr] = useState(report.summaryUr);
  const [questionsUr, setQuestionsUr] = useState(report.questionsUr);
  const [explanationsUrByKey, setExplanationsUrByKey] = useState<
    Record<string, string>
  >(() => {
    const map: Record<string, string> = {};
    for (const r of results) {
      if (r.explanationUr) map[r.testKey] = r.explanationUr;
    }
    return map;
  });

  const [translating, setTranslating] = useState(false);
  const [translateError, setTranslateError] = useState<string | null>(null);
  const [checkedQuestions, setCheckedQuestions] = useState<Record<number, boolean>>({});

  // Feedback state
  const [helpful, setHelpful] = useState<boolean | null>(
    initialFeedback ? initialFeedback.helpful : null
  );
  const [extractionCorrect, setExtractionCorrect] = useState<boolean | null>(
    initialFeedback ? initialFeedback.extractionCorrect : null
  );
  const [comment, setComment] = useState(initialFeedback?.comment ?? "");
  const [savingFeedback, setSavingFeedback] = useState(false);
  const [feedbackSaved, setFeedbackSaved] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  // Delete report state
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleLanguageSwitch(nextLang: "en" | "ur") {
    setTranslateError(null);
    if (nextLang === "en") {
      setLang("en");
      return;
    }

    // If Urdu is already cached on this report, switch immediately
    if (summaryUr && questionsUr.length > 0) {
      setLang("ur");
      return;
    }

    // Otherwise generate & cache Urdu on demand
    setTranslating(true);
    try {
      const res = await fetch(`/api/reports/${report.id}/translate`, {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setTranslateError(data.error ?? "Unable to load Urdu translation right now.");
        setTranslating(false);
        return;
      }

      setSummaryUr(data.summaryUr ?? "");
      setQuestionsUr(data.questionsUr ?? []);
      setExplanationsUrByKey(data.explanationsUrByKey ?? {});
      setLang("ur");
    } catch {
      setTranslateError("Network error while translating to Urdu. Please try again.");
    } finally {
      setTranslating(false);
    }
  }

  async function handleFeedbackSubmit(e: FormEvent) {
    e.preventDefault();
    if (helpful === null || extractionCorrect === null) {
      setFeedbackError("Please answer both quick questions before submitting.");
      return;
    }

    setFeedbackError(null);
    setSavingFeedback(true);
    setFeedbackSaved(false);

    try {
      const res = await fetch(`/api/reports/${report.id}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          helpful,
          extractionCorrect,
          comment: comment.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedbackError(data.error ?? "Could not save your feedback.");
      } else {
        setFeedbackSaved(true);
      }
    } catch {
      setFeedbackError("Network error while saving feedback.");
    } finally {
      setSavingFeedback(false);
    }
  }

  async function handleDeleteReport() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/reports/${report.id}`, { method: "DELETE" });
      if (res.ok) {
        router.push("/dashboard");
        router.refresh();
      } else {
        setDeleting(false);
        setConfirmDelete(false);
      }
    } catch {
      setDeleting(false);
    }
  }

  const flaggedResults = results.filter(
    (r) => r.flag === "low" || r.flag === "high" || r.flag === "no_range"
  );
  const normalResults = results.filter((r) => r.flag === "normal");
  const activeQuestions =
    lang === "ur" && questionsUr.length > 0 ? questionsUr : report.questions;

  return (
    <div className="space-y-6">
      {/* Top breadcrumb & actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between no-print">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:text-teal-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Dashboard
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {/* English / Urdu Toggle */}
          <div
            role="group"
            aria-label="Explanation language"
            className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5"
          >
            <button
              type="button"
              onClick={() => handleLanguageSwitch("en")}
              disabled={translating}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                lang === "en"
                  ? "bg-teal-700 text-white"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => handleLanguageSwitch("ur")}
              disabled={translating}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                lang === "ur"
                  ? "bg-teal-700 text-white"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              {translating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Languages className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              اردو
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.print()}
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print / Save PDF
          </Button>

          {!confirmDelete ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setConfirmDelete(true)}
              className="text-rose-700 hover:bg-rose-50 hover:text-rose-800"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Delete
            </Button>
          ) : (
            <div className="flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1">
              <span className="text-xs font-medium text-rose-900">Delete?</span>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={deleting}
                onClick={handleDeleteReport}
                className="h-7 px-2 text-xs"
              >
                {deleting ? "Deleting..." : "Confirm"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={deleting}
                onClick={() => setConfirmDelete(false)}
                className="h-7 px-2 text-xs"
              >
                Cancel
              </Button>
            </div>
          )}
        </div>
      </div>

      {translateError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 no-print">
          {translateError}
        </div>
      )}

      {/* Mandatory Educational Disclaimer */}
      <DisclaimerBanner />

      {/* Safety Rule #5: Fixed, rule-based critical banner (comes from code, NEVER LLM) */}
      {report.criticalBanner && (
        <div
          role="alert"
          className="rounded-xl border-2 border-rose-300 bg-rose-50 px-4 py-4 text-rose-950"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-rose-700"
              aria-hidden="true"
            />
            <div className="space-y-1.5">
              <p className="text-sm font-bold text-rose-900">
                {CRITICAL_BANNER_TEXT}
              </p>
              {lang === "ur" && (
                <p className="font-urdu text-base text-rose-900" dir="rtl">
                  {CRITICAL_BANNER_TEXT_UR}
                </p>
              )}
              {report.criticalReasons.length > 0 && (
                <ul className="list-disc pl-5 text-xs text-rose-800 space-y-0.5">
                  {report.criticalReasons.map((reason, i) => (
                    <li key={i}>{reason}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Report Header */}
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {report.labName || "Lab Report Summary"}
        </h1>
        <p className="text-sm text-slate-600">
          Report Date: <strong>{formatDate(report.reportDate)}</strong> · Profile:{" "}
          <strong>{report.personLabel}</strong> · {results.length} confirmed test
          {results.length === 1 ? "" : "s"}
        </p>
      </div>

      {/* Overall Plain-Language Summary */}
      <Card>
        <CardHeader>
          <CardTitle>
            {lang === "ur" ? "مجموعی خلاصہ (Summary)" : "Overall Summary"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {lang === "ur" && summaryUr ? (
            <p className="font-urdu text-lg text-slate-800" dir="rtl">
              {summaryUr}
            </p>
          ) : (
            <p className="text-base text-slate-700 leading-relaxed">
              {report.summary}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Flagged Results Table */}
      <Card>
        <CardHeader>
          <CardTitle>Confirmed Test Results &amp; Flags</CardTitle>
          <CardDescription>
            Flags are computed strictly by code from your report&apos;s printed
            reference ranges.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <th className="py-2.5 pr-4">Test</th>
                  <th className="py-2.5 pr-4">Value</th>
                  <th className="py-2.5 pr-4">Printed Range</th>
                  <th className="py-2.5 pr-4">Flag</th>
                  <th className="py-2.5">Trend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {results.map((r) => (
                  <tr key={r.id} className={r.isCritical ? "bg-rose-50/40" : ""}>
                    <td className="py-3 pr-4 font-medium text-slate-900">
                      {r.displayName}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                      {r.value} {r.unit}
                    </td>
                    <td className="py-3 pr-4 text-slate-600 whitespace-nowrap">
                      {r.refLow !== null || r.refHigh !== null
                        ? r.rawRangeText ||
                          `${r.refLow ?? "—"} - ${r.refHigh ?? "—"}`
                        : "No range on report"}
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap">
                      <FlagBadge flag={r.flag} />
                    </td>
                    <td className="py-3 whitespace-nowrap">
                      <TrendIndicator
                        trend={r.trend}
                        previousValue={r.previousValue}
                        unit={r.unit}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Plain-Language Explanation Cards */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">
          {lang === "ur"
            ? "ٹیسٹ کی سادہ وضاحت (Explanations)"
            : "Plain-Language Explanations"}
        </h2>

        {flaggedResults.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {flaggedResults.map((r) => {
              const urText = explanationsUrByKey[r.testKey];
              return (
                <Card key={r.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <CardTitle className="text-base">{r.displayName}</CardTitle>
                        <CardDescription>
                          {r.value} {r.unit} ·{" "}
                          {r.refLow !== null || r.refHigh !== null
                            ? `Printed range: ${r.rawRangeText || `${r.refLow ?? ""} - ${r.refHigh ?? ""}`}`
                            : "No range on report"}
                        </CardDescription>
                      </div>
                      <FlagBadge flag={r.flag} />
                    </div>
                  </CardHeader>
                  <CardContent>
                    {lang === "ur" && urText ? (
                      <p className="font-urdu text-base text-slate-800" dir="rtl">
                        {urText}
                      </p>
                    ) : (
                      <p className="text-sm text-slate-700 leading-relaxed">
                        {r.explanation}
                      </p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card>
            <CardContent className="pt-6 text-sm text-slate-700">
              All confirmed tests on this report are within the printed reference
              ranges. Still share your full report with your doctor for context.
            </CardContent>
          </Card>
        )}

        {normalResults.length > 0 && (
          <details className="rounded-xl border border-slate-200 bg-white px-5 py-4">
            <summary className="cursor-pointer text-sm font-semibold text-slate-800">
              View notes for {normalResults.length} in-range test
              {normalResults.length === 1 ? "" : "s"}
            </summary>
            <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
              {normalResults.map((r) => {
                const urText = explanationsUrByKey[r.testKey];
                return (
                  <div key={r.id} className="text-sm">
                    <p className="font-semibold text-slate-900">
                      {r.displayName} ({r.value} {r.unit})
                    </p>
                    {lang === "ur" && urText ? (
                      <p className="font-urdu text-base text-slate-700" dir="rtl">
                        {urText}
                      </p>
                    ) : (
                      <p className="text-slate-600">{r.explanation}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </details>
        )}
      </section>

      {/* Questions to Ask Your Doctor Checklist */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <CardTitle>
              {lang === "ur"
                ? "ڈاکٹر سے پوچھنے کے سوالات (Questions for Your Doctor)"
                : "Questions to Ask Your Doctor"}
            </CardTitle>
          </div>
          <CardDescription>
            Check off the questions you want to bring to your appointment (or
            print this page as a PDF).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3">
            {activeQuestions.map((q, idx) => (
              <li key={idx}>
                <label className="flex items-start gap-3 cursor-pointer rounded-lg border border-slate-100 bg-slate-50/70 p-3 hover:bg-slate-100/70 transition-colors">
                  <input
                    type="checkbox"
                    checked={Boolean(checkedQuestions[idx])}
                    onChange={(e) =>
                      setCheckedQuestions((prev) => ({
                        ...prev,
                        [idx]: e.target.checked,
                      }))
                    }
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600 shrink-0"
                  />
                  <span
                    dir={lang === "ur" && questionsUr.length > 0 ? "rtl" : "ltr"}
                    className={
                      lang === "ur" && questionsUr.length > 0
                        ? "font-urdu text-base text-slate-800 flex-1"
                        : "text-sm text-slate-800 leading-relaxed flex-1"
                    }
                  >
                    {q}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Feedback & Report-a-Problem Widget */}
      <Card className="no-print">
        <CardHeader>
          <CardTitle className="text-lg">Help Us Measure Accuracy &amp; Quality</CardTitle>
          <CardDescription>
            Your answers are saved privately and summarized on your dashboard.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleFeedbackSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-800">
                  Was this explanation helpful?
                </p>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={helpful === true ? "default" : "outline"}
                    onClick={() => setHelpful(true)}
                  >
                    <ThumbsUp className="h-4 w-4" aria-hidden="true" />
                    Yes, helpful
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={helpful === false ? "default" : "outline"}
                    onClick={() => setHelpful(false)}
                  >
                    <ThumbsDown className="h-4 w-4" aria-hidden="true" />
                    Not helpful
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-800">
                  Were the extracted values correct?
                </p>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={extractionCorrect === true ? "default" : "outline"}
                    onClick={() => setExtractionCorrect(true)}
                  >
                    Yes, accurate
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={extractionCorrect === false ? "default" : "outline"}
                    onClick={() => setExtractionCorrect(false)}
                  >
                    Needed fixes
                  </Button>
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="feedback-comment"
                className="block text-sm font-medium text-slate-800 mb-1.5"
              >
                Report a problem or leave a note (optional)
              </label>
              <textarea
                id="feedback-comment"
                rows={2}
                maxLength={500}
                placeholder="Did anything look confusing, inaccurate, or unsafe?"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>

            {feedbackError && (
              <p className="text-sm text-rose-700">{feedbackError}</p>
            )}
            {feedbackSaved && (
              <p className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Thank you! Your feedback has been saved.
              </p>
            )}

            <div>
              <Button type="submit" disabled={savingFeedback}>
                {savingFeedback ? "Saving..." : "Save Feedback"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
