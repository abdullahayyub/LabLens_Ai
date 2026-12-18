"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertCircle, Info, LineChart as LineChartIcon, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";

interface TrackedTest {
  testKey: string;
  displayName: string;
  count: number;
  latestValue: number;
  latestUnit: string;
  latestFlag: string;
}

interface ChartPoint {
  reportId: string;
  reportDate: string;
  dateLabel: string;
  labName: string;
  value: number;
  unit: string;
  refLow: number | null;
  refHigh: number | null;
  rawRangeText: string;
  flag: "low" | "normal" | "high" | "no_range";
}

interface HistoryPayload {
  testKey: string;
  displayName: string;
  personLabel: string;
  primaryUnit: string;
  availableUnits: string[];
  unitMismatchCount: number;
  refBand: { refLow: number | null; refHigh: number | null };
  points: ChartPoint[];
}

interface TrendChartsViewProps {
  persons: Array<{ id: string; label: string }>;
}

export function TrendChartsView({ persons }: TrendChartsViewProps) {
  const [personId, setPersonId] = useState(persons[0]?.id ?? "");
  const [tests, setTests] = useState<TrackedTest[]>([]);
  const [selectedTestKey, setSelectedTestKey] = useState("");
  const [selectedUnit, setSelectedUnit] = useState("");

  const [loadingTests, setLoadingTests] = useState(true);
  const [loadingChart, setLoadingChart] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chartData, setChartData] = useState<HistoryPayload | null>(null);

  // 1. Load tracked tests whenever person profile changes
  useEffect(() => {
    let active = true;
    async function loadTests() {
      setLoadingTests(true);
      setError(null);
      setChartData(null);
      setSelectedUnit("");
      try {
        const res = await fetch(
          `/api/tests?personId=${encodeURIComponent(personId)}`
        );
        const data = await res.json().catch(() => ({}));
        if (!active) return;

        if (!res.ok) {
          setError(data.error ?? "Unable to load tracked tests.");
          setTests([]);
          setSelectedTestKey("");
        } else {
          const list: TrackedTest[] = data.tests ?? [];
          setTests(list);
          setSelectedTestKey(list[0]?.testKey ?? "");
        }
      } catch {
        if (active) setError("Network error loading tests.");
      } finally {
        if (active) setLoadingTests(false);
      }
    }
    void loadTests();
    return () => {
      active = false;
    };
  }, [personId]);

  // 2. Load chronological series whenever test or unit changes
  useEffect(() => {
    if (!selectedTestKey) return;

    let active = true;
    async function loadHistory() {
      setLoadingChart(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (personId) params.set("personId", personId);
        if (selectedUnit) params.set("unit", selectedUnit);

        const res = await fetch(
          `/api/tests/${encodeURIComponent(selectedTestKey)}/history?${params.toString()}`
        );
        const data = await res.json().catch(() => ({}));
        if (!active) return;

        if (!res.ok) {
          setError(data.error ?? "Unable to load trend data.");
          setChartData(null);
        } else {
          setChartData(data);
        }
      } catch {
        if (active) setError("Network error while loading trend chart.");
      } finally {
        if (active) setLoadingChart(false);
      }
    }
    void loadHistory();
    return () => {
      active = false;
    };
  }, [personId, selectedTestKey, selectedUnit]);

  // Compute Y-axis domain cleanly including printed reference bounds
  let yMin = 0;
  let yMax = 10;
  if (chartData && chartData.points.length > 0) {
    const nums: number[] = chartData.points.map((p) => p.value);
    if (chartData.refBand.refLow !== null) nums.push(chartData.refBand.refLow);
    if (chartData.refBand.refHigh !== null) nums.push(chartData.refBand.refHigh);
    const rawMin = Math.min(...nums);
    const rawMax = Math.max(...nums);
    const pad = Math.max((rawMax - rawMin) * 0.15, rawMax * 0.1, 1);
    yMin = Math.max(0, Math.floor((rawMin - pad) * 10) / 10);
    yMax = Math.ceil((rawMax + pad) * 10) / 10;
  }

  return (
    <div className="space-y-6">
      {/* Controls */}
      <Card>
        <CardContent className="pt-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label htmlFor="chart-person" className="text-xs">
                Person profile
              </Label>
              <select
                id="chart-person"
                value={personId}
                onChange={(e) => setPersonId(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              >
                {persons.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="chart-test" className="text-xs">
                Lab test
              </Label>
              <select
                id="chart-test"
                value={selectedTestKey}
                disabled={loadingTests || tests.length === 0}
                onChange={(e) => {
                  setSelectedTestKey(e.target.value);
                  setSelectedUnit("");
                }}
                className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:opacity-50"
              >
                {tests.length === 0 ? (
                  <option value="">No tests saved yet</option>
                ) : (
                  tests.map((t) => (
                    <option key={t.testKey} value={t.testKey}>
                      {t.displayName} ({t.count} reading{t.count === 1 ? "" : "s"})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <Label htmlFor="chart-unit" className="text-xs">
                Unit group
              </Label>
              <select
                id="chart-unit"
                value={selectedUnit || chartData?.primaryUnit || ""}
                disabled={!chartData || chartData.availableUnits.length <= 1}
                onChange={(e) => setSelectedUnit(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:opacity-60"
              >
                {chartData && chartData.availableUnits.length > 0 ? (
                  chartData.availableUnits.map((u) => (
                    <option key={u} value={u}>
                      {u || "(no unit)"}
                    </option>
                  ))
                ) : (
                  <option value="">—</option>
                )}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading skeleton */}
      {loadingTests || loadingChart ? (
        <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white p-6">
          <div className="h-5 w-48 rounded bg-slate-200" />
          <div className="mt-6 h-56 w-full rounded bg-slate-100" />
        </div>
      ) : tests.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-700">
              <LineChartIcon className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="text-lg font-semibold text-slate-900">
              No trend data for this profile yet
            </h2>
            <p className="mt-1 max-w-md text-sm text-slate-600">
              Upload at least one lab report to begin tracking values over time.
            </p>
            <div className="mt-5">
              <Link
                href="/upload"
                className={buttonVariants({ variant: "default" })}
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                Upload Lab Report
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : chartData ? (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <CardTitle>
                  {chartData.displayName}
                  {chartData.primaryUnit ? ` (${chartData.primaryUnit})` : ""}
                </CardTitle>
                <CardDescription>
                  Profile: {chartData.personLabel} · {chartData.points.length}{" "}
                  reading{chartData.points.length === 1 ? "" : "s"} in matching
                  unit
                  {chartData.refBand.refLow !== null ||
                  chartData.refBand.refHigh !== null
                    ? ` · Shaded printed range: ${chartData.refBand.refLow ?? "—"} to ${chartData.refBand.refHigh ?? "—"} ${chartData.primaryUnit}`
                    : " · No printed reference range on file"}
                </CardDescription>
              </div>
              {chartData.refBand.refLow !== null &&
                chartData.refBand.refHigh !== null && (
                  <Badge variant="normal">Shaded band = Printed normal range</Badge>
                )}
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            {chartData.unitMismatchCount > 0 && (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                <span>
                  {chartData.unitMismatchCount} reading(s) used a different unit
                  and were kept separate so values are never mixed on the same
                  axis. Switch the &quot;Unit group&quot; selector above to view
                  them.
                </span>
              </div>
            )}

            {chartData.points.length === 1 && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                Only 1 reading exists for this test so far. Upload future
                reports to see the trend line develop over time.
              </div>
            )}

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={chartData.points}
                  margin={{ top: 16, right: 20, left: 4, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="dateLabel"
                    tick={{ fontSize: 12, fill: "#475569" }}
                  />
                  <YAxis
                    domain={[yMin, yMax]}
                    tick={{ fontSize: 12, fill: "#475569" }}
                    width={52}
                  />

                  {/* Shaded printed reference range band (only when both bounds exist) */}
                  {chartData.refBand.refLow !== null &&
                    chartData.refBand.refHigh !== null && (
                      <ReferenceArea
                        y1={chartData.refBand.refLow}
                        y2={chartData.refBand.refHigh}
                        fill="#10b981"
                        fillOpacity={0.14}
                        strokeOpacity={0}
                      />
                    )}

                  {/* One-sided upper bound line (e.g. LDL < 130) */}
                  {chartData.refBand.refLow === null &&
                    chartData.refBand.refHigh !== null && (
                      <ReferenceLine
                        y={chartData.refBand.refHigh}
                        stroke="#059669"
                        strokeDasharray="4 4"
                      />
                    )}

                  {/* One-sided lower bound line (e.g. HDL > 40) */}
                  {chartData.refBand.refLow !== null &&
                    chartData.refBand.refHigh === null && (
                      <ReferenceLine
                        y={chartData.refBand.refLow}
                        stroke="#059669"
                        strokeDasharray="4 4"
                      />
                    )}

                  <Tooltip
                    formatter={(val) => [
                      `${val} ${chartData.primaryUnit}`,
                      chartData.displayName,
                    ]}
                    labelFormatter={(label, payload) => {
                      const pt = payload?.[0]?.payload as ChartPoint | undefined;
                      return pt ? `${label} — ${pt.labName}` : String(label);
                    }}
                    contentStyle={{
                      borderRadius: "10px",
                      borderColor: "#cbd5e1",
                      fontSize: "13px",
                    }}
                  />

                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="#0f766e"
                    strokeWidth={2.5}
                    dot={{ r: 5, fill: "#0f766e", strokeWidth: 2, stroke: "#fff" }}
                    activeDot={{ r: 7 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Table of plotted readings with direct links back to each report */}
            <div className="overflow-x-auto border-t border-slate-100 pt-4">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-600">
                    <th className="py-2 pr-4">Date</th>
                    <th className="py-2 pr-4">Lab</th>
                    <th className="py-2 pr-4">Value</th>
                    <th className="py-2 pr-4">Flag</th>
                    <th className="py-2">Report</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {chartData.points.map((pt) => (
                    <tr key={`${pt.reportId}-${pt.reportDate}`}>
                      <td className="py-2.5 pr-4 text-slate-700 whitespace-nowrap">
                        {pt.dateLabel}
                      </td>
                      <td className="py-2.5 pr-4 text-slate-700">
                        {pt.labName}
                      </td>
                      <td className="py-2.5 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                        {pt.value} {pt.unit}
                      </td>
                      <td className="py-2.5 pr-4 whitespace-nowrap">
                        <Badge
                          variant={
                            pt.flag === "high"
                              ? "high"
                              : pt.flag === "low"
                                ? "low"
                                : pt.flag === "normal"
                                  ? "normal"
                                  : "neutral"
                          }
                        >
                          {pt.flag === "no_range" ? "No range" : pt.flag}
                        </Badge>
                      </td>
                      <td className="py-2.5">
                        <Link
                          href={`/reports/${pt.reportId}`}
                          className="text-xs font-semibold text-teal-700 hover:underline"
                        >
                          View report
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
