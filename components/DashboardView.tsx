"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileText,
  History,
  LineChart,
  ThumbsUp,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface DashboardStats {
  totalReports: number;
  personCount: number;
  latestReport: {
    id: string;
    labName: string;
    reportDate: string;
    summary: string;
    criticalBanner: boolean;
    totalTests: number;
    flaggedTests: number;
  } | null;
  mostFrequentlyFlagged: Array<{
    testKey: string;
    displayName: string;
    flaggedCount: number;
    lastFlag: "low" | "high";
  }>;
  extractionAccuracy: {
    totalFields: number;
    fieldsCorrected: number;
    accuracyPercent: number | null;
  };
  feedbackSummary: {
    totalFeedback: number;
    helpfulCount: number;
    extractionCorrectCount: number;
    helpfulRatePercent: number | null;
    extractionCorrectRatePercent: number | null;
  };
  usage: {
    used: number;
    limit: number;
    remaining: number;
  };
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

export function DashboardView() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/dashboard/stats");
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        if (!res.ok) {
          setError(data.error ?? "Unable to load dashboard stats.");
        } else {
          setStats(data);
        }
      } catch {
        if (active) setError("Network error while loading dashboard.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="h-3 w-24 rounded bg-slate-200" />
              <div className="mt-4 h-7 w-16 rounded bg-slate-200" />
              <div className="mt-3 h-3 w-36 rounded bg-slate-100" />
            </div>
          ))}
        </div>
        <div className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white p-6" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div
        role="alert"
        className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-4 text-sm text-rose-900"
      >
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{error ?? "Unable to display dashboard metrics."}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Saved Reports</CardDescription>
              <FileText className="h-4 w-4 text-teal-700" aria-hidden="true" />
            </div>
            <CardTitle className="text-3xl font-bold">{stats.totalReports}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-600">
            Across {stats.personCount} person profile
            {stats.personCount === 1 ? "" : "s"}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Flagged in Latest</CardDescription>
              <Activity className="h-4 w-4 text-amber-600" aria-hidden="true" />
            </div>
            <CardTitle className="text-3xl font-bold">
              {stats.latestReport ? stats.latestReport.flaggedTests : "—"}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-600">
            {stats.latestReport
              ? `Out of ${stats.latestReport.totalTests} confirmed tests`
              : "Upload a report to see flags"}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Extraction Accuracy</CardDescription>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            </div>
            <CardTitle className="text-3xl font-bold">
              {stats.extractionAccuracy.accuracyPercent !== null
                ? `${stats.extractionAccuracy.accuracyPercent}%`
                : "—"}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-600">
            {stats.extractionAccuracy.totalFields > 0
              ? `Measured from ${stats.extractionAccuracy.fieldsCorrected} edit(s) across ${stats.extractionAccuracy.totalFields} fields`
              : "Measured automatically when you confirm reports"}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Today&apos;s Quota</CardDescription>
              <Upload className="h-4 w-4 text-teal-700" aria-hidden="true" />
            </div>
            <CardTitle className="text-3xl font-bold">
              {stats.usage.remaining} / {stats.usage.limit}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-600">
            {stats.usage.used} report{stats.usage.used === 1 ? "" : "s"} uploaded
            today
          </CardContent>
        </Card>
      </div>

      {/* Empty state if brand-new account */}
      {stats.totalReports === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-700">
              <Upload className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="text-lg font-bold text-slate-900">
              Upload your first lab report
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-slate-600">
              Snap a photo or upload a PDF of a CBC, HbA1c, lipid profile, LFT,
              RFT, thyroid, or vitamin D report to get started.
            </p>
            <div className="mt-5">
              <Link
                href="/upload"
                className={buttonVariants({ variant: "default", size: "lg" })}
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                Upload Lab Report
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          {/* Latest Report Summary */}
          {stats.latestReport && (
            <Card className="lg:col-span-2">
              <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <CardDescription>Latest Lab Report</CardDescription>
                  <CardTitle className="mt-1">
                    {stats.latestReport.labName}
                  </CardTitle>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {formatDate(stats.latestReport.reportDate)} ·{" "}
                    {stats.latestReport.totalTests} tests
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {stats.latestReport.criticalBanner && (
                    <Badge variant="critical">
                      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                      Critical notice
                    </Badge>
                  )}
                  <Link
                    href={`/reports/${stats.latestReport.id}`}
                    className={buttonVariants({ variant: "secondary", size: "sm" })}
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    Open Report
                  </Link>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-slate-700 leading-relaxed">
                  {stats.latestReport.summary}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Link
                    href="/history"
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    <History className="h-4 w-4" aria-hidden="true" />
                    View All History
                  </Link>
                  <Link
                    href="/charts"
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    <LineChart className="h-4 w-4" aria-hidden="true" />
                    Explore Trend Charts
                  </Link>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Most Frequently Flagged Tests */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Most Frequently Flagged</CardTitle>
              <CardDescription>
                Tests most often outside your printed reference ranges.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {stats.mostFrequentlyFlagged.length === 0 ? (
                <p className="text-sm text-slate-600">
                  No out-of-range tests recorded yet.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {stats.mostFrequentlyFlagged.map((item) => (
                    <li
                      key={item.testKey}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 text-sm"
                    >
                      <span className="font-medium text-slate-900 truncate">
                        {item.displayName}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Badge
                          variant={item.lastFlag === "high" ? "high" : "low"}
                        >
                          {item.lastFlag}
                        </Badge>
                        <span className="text-xs font-semibold text-slate-600">
                          ×{item.flaggedCount}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Feedback Summary Card */}
          <Card className="lg:col-span-3">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <ThumbsUp className="h-4 w-4 text-teal-700" aria-hidden="true" />
                <CardTitle className="text-base">Your Quality Feedback Summary</CardTitle>
              </div>
              <CardDescription>
                Aggregated from your &quot;Was this explanation helpful?&quot; and
                &quot;Were the extracted values correct?&quot; responses.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {stats.feedbackSummary.totalFeedback === 0 ? (
                <p className="text-sm text-slate-600">
                  No feedback submitted yet. Open any report to rate its
                  explanation quality and extraction accuracy.
                </p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5">
                    <p className="text-xs text-slate-600">Feedback submitted</p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">
                      {stats.feedbackSummary.totalFeedback}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5">
                    <p className="text-xs text-slate-600">Explanations rated helpful</p>
                    <p className="mt-1 text-2xl font-bold text-teal-700">
                      {stats.feedbackSummary.helpfulRatePercent}%
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5">
                    <p className="text-xs text-slate-600">Extractions rated accurate</p>
                    <p className="mt-1 text-2xl font-bold text-emerald-700">
                      {stats.feedbackSummary.extractionCorrectRatePercent}%
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
