"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ExtractedRow, ExtractionDraft } from "@/components/UploadReportFlow";

interface ConfirmationTableProps {
  initialDraft: ExtractionDraft;
  personId: string;
  onReset: () => void;
}

/**
 * Counts how many extracted fields the user corrected compared with the
 * original Vision AI snapshot. Saved on the report to measure real-world
 * extraction accuracy honestly on the Dashboard.
 */
function countFieldCorrections(
  original: ExtractedRow[],
  edited: ExtractedRow[]
): { fieldsCorrectedCount: number; totalFields: number } {
  const FIELDS_PER_ROW = 5; // displayName, value, unit, refLow, refHigh
  const originalById = new Map(original.map((row) => [row.id, row]));

  let corrected = 0;

  for (const row of edited) {
    const orig = originalById.get(row.id);
    if (!orig) {
      // User had to manually add a missed row -> 5 fields corrected
      corrected += FIELDS_PER_ROW;
      continue;
    }
    if (orig.displayName.trim() !== row.displayName.trim()) corrected += 1;
    if (orig.value.trim() !== row.value.trim()) corrected += 1;
    if (orig.unit.trim() !== row.unit.trim()) corrected += 1;
    if (orig.refLow.trim() !== row.refLow.trim()) corrected += 1;
    if (orig.refHigh.trim() !== row.refHigh.trim()) corrected += 1;
  }

  // Rows removed by user (spurious extractions) also count as corrections
  const editedIds = new Set(edited.map((r) => r.id));
  for (const orig of original) {
    if (!editedIds.has(orig.id)) {
      corrected += FIELDS_PER_ROW;
    }
  }

  const totalFields = Math.max(original.length, edited.length) * FIELDS_PER_ROW;
  return { fieldsCorrectedCount: corrected, totalFields };
}

export function ConfirmationTable({
  initialDraft,
  personId,
  onReset,
}: ConfirmationTableProps) {
  const router = useRouter();
  const [reportDate, setReportDate] = useState(initialDraft.reportDate);
  const [labName, setLabName] = useState(initialDraft.labName);
  const [rows, setRows] = useState<ExtractedRow[]>(
    initialDraft.tests.length > 0
      ? initialDraft.tests
      : [
          {
            id: "manual-row-0",
            testKey: "",
            displayName: "",
            value: "",
            unit: "",
            refLow: "",
            refHigh: "",
            rawRangeText: "",
            printedCritical: false,
          },
        ]
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateRow(
    id: string,
    field: keyof ExtractedRow,
    val: string | boolean
  ) {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: val } : r))
    );
  }

  function addRow() {
    setRows((prev) => [
      ...prev,
      {
        id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        testKey: "",
        displayName: "",
        value: "",
        unit: "",
        refLow: "",
        refHigh: "",
        rawRangeText: "",
        printedCritical: false,
      },
    ]);
  }

  function removeRow(id: string) {
    setRows((prev) => prev.filter((r) => r.id !== id));
  }

  async function handleConfirm(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (rows.length === 0) {
      setError("Please add at least one lab test row before confirming.");
      return;
    }

    const formattedTests = [];
    for (let i = 0; i < rows.length; i += 1) {
      const r = rows[i];
      const name = r.displayName.trim();
      const numVal = Number(r.value.replace(/,/g, "").trim());

      if (!name) {
        setError(`Row ${i + 1}: Please enter a test name or remove the empty row.`);
        return;
      }
      if (!r.value.trim() || !Number.isFinite(numVal)) {
        setError(`Row ${i + 1} (${name}): Value must be a valid number.`);
        return;
      }

      const refLowStr = r.refLow.replace(/,/g, "").trim();
      const refHighStr = r.refHigh.replace(/,/g, "").trim();
      const refLow = refLowStr === "" ? null : Number(refLowStr);
      const refHigh = refHighStr === "" ? null : Number(refHighStr);

      if (refLow !== null && !Number.isFinite(refLow)) {
        setError(`Row ${i + 1} (${name}): Low reference bound must be a number or blank.`);
        return;
      }
      if (refHigh !== null && !Number.isFinite(refHigh)) {
        setError(`Row ${i + 1} (${name}): High reference bound must be a number or blank.`);
        return;
      }

      const rawRangeText =
        r.rawRangeText.trim() ||
        (refLow !== null && refHigh !== null
          ? `${refLow} - ${refHigh}`
          : refHigh !== null
            ? `< ${refHigh}`
            : refLow !== null
              ? `> ${refLow}`
              : "");

      formattedTests.push({
        displayName: name,
        value: numVal,
        unit: r.unit.trim(),
        refLow,
        refHigh,
        rawRangeText,
        printedCritical: r.printedCritical,
      });
    }

    const { fieldsCorrectedCount, totalFields } = countFieldCorrections(
      initialDraft.tests,
      rows
    );

    setSubmitting(true);

    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          personId,
          reportDate,
          labName: labName.trim(),
          fieldsCorrectedCount,
          totalFields,
          tests: formattedTests,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Unable to save this report. Please try again.");
        setSubmitting(false);
        return;
      }

      router.push(`/reports/${data.id}`);
      router.refresh();
    } catch {
      setError("Network error while saving your report. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleConfirm} className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle>Step 2: Review &amp; Confirm Extracted Values</CardTitle>
            <CardDescription>
              Check every number against your paper report. Fix any OCR mistake,
              add missing rows, or remove extra rows. Leave range fields blank if
              no range was printed on your report.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={submitting}
            onClick={onReset}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Upload Different File
          </Button>
        </CardHeader>

        <CardContent className="space-y-6">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {initialDraft.tests.length === 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
              No numeric rows were automatically detected from this image. You
              can either upload a clearer photo or type your lab rows below.
            </div>
          )}

          {/* Report Metadata */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="report-date">Report date</Label>
              <Input
                id="report-date"
                type="date"
                required
                value={reportDate}
                onChange={(e) => setReportDate(e.target.value)}
                disabled={submitting}
              />
            </div>
            <div>
              <Label htmlFor="lab-name">Lab name (optional)</Label>
              <Input
                id="lab-name"
                type="text"
                placeholder="e.g. Chughtai Lab, Aga Khan Lab"
                maxLength={120}
                value={labName}
                onChange={(e) => setLabName(e.target.value)}
                disabled={submitting}
              />
            </div>
          </div>

          {/* Editable Test Rows */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                Extracted Tests ({rows.length})
              </h3>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={addRow}
                disabled={submitting}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Test Row
              </Button>
            </div>

            <div className="space-y-3">
              {rows.map((row, index) => (
                <div
                  key={row.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5"
                >
                  <div className="grid gap-3 sm:grid-cols-12 items-end">
                    <div className="sm:col-span-4">
                      <Label htmlFor={`name-${row.id}`} className="text-xs">
                        Test Name #{index + 1}
                      </Label>
                      <Input
                        id={`name-${row.id}`}
                        value={row.displayName}
                        onChange={(e) =>
                          updateRow(row.id, "displayName", e.target.value)
                        }
                        placeholder="e.g. Hemoglobin"
                        required
                        disabled={submitting}
                        className="h-10"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:col-span-3">
                      <div>
                        <Label htmlFor={`val-${row.id}`} className="text-xs">
                          Value
                        </Label>
                        <Input
                          id={`val-${row.id}`}
                          inputMode="decimal"
                          value={row.value}
                          onChange={(e) =>
                            updateRow(row.id, "value", e.target.value)
                          }
                          placeholder="13.8"
                          required
                          disabled={submitting}
                          className="h-10"
                        />
                      </div>
                      <div>
                        <Label htmlFor={`unit-${row.id}`} className="text-xs">
                          Unit
                        </Label>
                        <Input
                          id={`unit-${row.id}`}
                          value={row.unit}
                          onChange={(e) =>
                            updateRow(row.id, "unit", e.target.value)
                          }
                          placeholder="g/dL"
                          disabled={submitting}
                          className="h-10"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:col-span-4">
                      <div>
                        <Label htmlFor={`low-${row.id}`} className="text-xs">
                          Ref Low
                        </Label>
                        <Input
                          id={`low-${row.id}`}
                          inputMode="decimal"
                          value={row.refLow}
                          onChange={(e) =>
                            updateRow(row.id, "refLow", e.target.value)
                          }
                          placeholder="Optional"
                          disabled={submitting}
                          className="h-10"
                        />
                      </div>
                      <div>
                        <Label htmlFor={`high-${row.id}`} className="text-xs">
                          Ref High
                        </Label>
                        <Input
                          id={`high-${row.id}`}
                          inputMode="decimal"
                          value={row.refHigh}
                          onChange={(e) =>
                            updateRow(row.id, "refHigh", e.target.value)
                          }
                          placeholder="Optional"
                          disabled={submitting}
                          className="h-10"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end sm:col-span-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Remove ${row.displayName || "row"}`}
                        disabled={submitting || rows.length <= 1}
                        onClick={() => removeRow(row.id)}
                        className="text-slate-500 hover:text-rose-700"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>

                  <label className="mt-2.5 inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={row.printedCritical}
                      onChange={(e) =>
                        updateRow(row.id, "printedCritical", e.target.checked)
                      }
                      disabled={submitting}
                      className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                    />
                    Report explicitly prints a &quot;Critical&quot; / &quot;Panic&quot; marker on this row
                  </label>
                </div>
              ))}
            </div>
          </div>

          {submitting && (
            <div className="rounded-xl border border-teal-200 bg-teal-50/80 px-4 py-3 text-sm text-teal-900">
              Computing deterministic flags, checking your history trends, and
              generating plain-language explanations (with automated safety
              verification)...
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={onReset}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" size="lg" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Saving &amp; Explaining...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Confirm Values &amp; Generate Explanation
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
