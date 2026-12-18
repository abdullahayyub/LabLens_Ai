"use client";

import { useRef, useState, type DragEvent, type ChangeEvent } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  FileText,
  Loader2,
  RefreshCw,
  Upload,
} from "lucide-react";
import { MAX_UPLOAD_BYTES, prepareFileForUpload } from "@/lib/imageCompress";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export interface PersonOption {
  id: string;
  label: string;
  isDefault: boolean;
}

export interface ExtractedRow {
  id: string;
  testKey: string;
  displayName: string;
  value: string;
  unit: string;
  refLow: string;
  refHigh: string;
  rawRangeText: string;
  printedCritical: boolean;
}

export interface ExtractionDraft {
  reportDate: string;
  labName: string;
  tests: ExtractedRow[];
  droppedCount: number;
  modelName: string;
  promptVersion: string;
}

interface UploadReportFlowProps {
  initialUsage: { used: number; limit: number; remaining: number };
  persons: PersonOption[];
  userLanguage: "en" | "ur";
}

function formatKB(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function UploadReportFlow({
  initialUsage,
  persons,
}: UploadReportFlowProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [usage, setUsage] = useState(initialUsage);
  const [selectedPersonId, setSelectedPersonId] = useState(
    persons[0]?.id ?? ""
  );
  const [isDragging, setIsDragging] = useState(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [compressionNote, setCompressionNote] = useState<string | null>(null);

  const [stage, setStage] = useState<
    "idle" | "compressing" | "extracting" | "extracted"
  >("idle");
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<ExtractionDraft | null>(null);

  async function handleFileSelected(rawFile: File | null) {
    if (!rawFile) return;
    setError(null);
    setDraft(null);
    setCompressionNote(null);

    const allowed = ["image/jpeg", "image/png", "application/pdf"];
    if (!allowed.includes(rawFile.type)) {
      setError("Unsupported file type. Please choose a JPG, PNG, or PDF file.");
      return;
    }

    setStage("compressing");
    try {
      const prepared = await prepareFileForUpload(rawFile);

      if (prepared.preparedBytes > MAX_UPLOAD_BYTES) {
        setError(
          `This file is ${formatKB(prepared.preparedBytes)}, which exceeds the 4 MB maximum. Please take a closer photo or upload fewer PDF pages.`
        );
        setStage("idle");
        return;
      }

      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (prepared.file.type.startsWith("image/")) {
        setPreviewUrl(URL.createObjectURL(prepared.file));
      } else {
        setPreviewUrl(null);
      }

      setSelectedFile(prepared.file);
      if (prepared.wasCompressed) {
        setCompressionNote(
          `Compressed in your browser: ${formatKB(prepared.originalBytes)} → ${formatKB(prepared.preparedBytes)}`
        );
      }
      setStage("idle");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not prepare this file for upload."
      );
      setStage("idle");
    }
  }

  function handleFileInputChange(e: ChangeEvent<HTMLInputElement>) {
    handleFileSelected(e.target.files?.[0] ?? null);
    e.target.value = "";
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    handleFileSelected(e.dataTransfer.files?.[0] ?? null);
  }

  async function handleExtract() {
    if (!selectedFile) return;
    setError(null);
    setStage("extracting");

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const res = await fetch("/api/reports/extract", {
        method: "POST",
        body: formData,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Extraction failed. Please try again.");
        if (data.usage) setUsage(data.usage);
        setStage("idle");
        return;
      }

      if (data.usage) setUsage(data.usage);

      const rows: ExtractedRow[] = (data.tests ?? []).map(
        (
          t: {
            testKey: string;
            displayName: string;
            value: number;
            unit: string;
            refLow: number | null;
            refHigh: number | null;
            rawRangeText: string;
            printedCritical: boolean;
          },
          idx: number
        ) => ({
          id: `row-${Date.now()}-${idx}`,
          testKey: t.testKey,
          displayName: t.displayName,
          value: String(t.value),
          unit: t.unit ?? "",
          refLow: t.refLow === null || t.refLow === undefined ? "" : String(t.refLow),
          refHigh: t.refHigh === null || t.refHigh === undefined ? "" : String(t.refHigh),
          rawRangeText: t.rawRangeText ?? "",
          printedCritical: Boolean(t.printedCritical),
        })
      );

      setDraft({
        reportDate: data.reportDate ?? new Date().toISOString().slice(0, 10),
        labName: data.labName ?? "",
        tests: rows,
        droppedCount: data.droppedCount ?? 0,
        modelName: data.modelName ?? "",
        promptVersion: data.promptVersion ?? "v2",
      });
      setStage("extracted");
    } catch {
      setError("Network error while contacting the extraction service. Please try again.");
      setStage("idle");
    }
  }

  function handleReset() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setCompressionNote(null);
    setDraft(null);
    setError(null);
    setStage("idle");
  }

  const limitReached = usage.remaining <= 0;

  return (
    <div className="space-y-6">
      {/* Top bar: Person selector + Daily quota badge */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <label
            htmlFor="person-select"
            className="text-sm font-medium text-slate-700 shrink-0"
          >
            Report belongs to:
          </label>
          <select
            id="person-select"
            value={selectedPersonId}
            onChange={(e) => setSelectedPersonId(e.target.value)}
            className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
          >
            {persons.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <Badge variant={limitReached ? "high" : "default"}>
          {usage.remaining} of {usage.limit} daily reports remaining
        </Badge>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Upload Dropzone & Preview */}
      {!draft && (
        <Card>
          <CardHeader>
            <CardTitle>Step 1: Select or Photograph Your Lab Report</CardTitle>
            <CardDescription>
              Supported formats: JPG, PNG, or PDF (max 4 MB, up to 3 pages). For
              best results, place the paper flat in good lighting.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-10 text-center transition-colors ${
                isDragging
                  ? "border-teal-600 bg-teal-50/60"
                  : "border-slate-300 bg-slate-50/70"
              }`}
            >
              <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-700">
                <Upload className="h-6 w-6" aria-hidden="true" />
              </span>
              <p className="text-base font-semibold text-slate-800">
                Drag and drop your lab report here
              </p>
              <p className="mt-1 text-sm text-slate-600">
                or choose a file / take a photo on your phone
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <Button
                  type="button"
                  variant="default"
                  disabled={limitReached || stage === "compressing" || stage === "extracting"}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  Choose JPG / PNG / PDF
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  disabled={limitReached || stage === "compressing" || stage === "extracting"}
                  onClick={() => cameraInputRef.current?.click()}
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  Take Photo
                </Button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,application/pdf"
                onChange={handleFileInputChange}
                className="hidden"
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileInputChange}
                className="hidden"
              />
            </div>

            {/* Selected File Preview */}
            {selectedFile && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                      <FileText className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {selectedFile.name}
                      </p>
                      <p className="text-xs text-slate-600">
                        {formatKB(selectedFile.size)} · {selectedFile.type}
                        {compressionNote ? ` · ${compressionNote}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={stage === "extracting"}
                      onClick={handleReset}
                    >
                      Change file
                    </Button>
                    <Button
                      type="button"
                      variant="default"
                      disabled={limitReached || stage === "extracting"}
                      onClick={handleExtract}
                    >
                      {stage === "extracting" ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          Extracting values...
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          Extract Test Values
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {previewUrl && (
                  <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50 max-h-80 flex justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewUrl}
                      alt="Preview of uploaded lab report"
                      className="max-h-80 w-auto object-contain"
                    />
                  </div>
                )}

                {stage === "extracting" && (
                  <div className="rounded-lg border border-teal-200 bg-teal-50/70 px-4 py-3 text-sm text-teal-900">
                    Reading test names, values, units, and printed ranges in
                    memory (patient personal details are ignored). This usually
                    takes 5–15 seconds...
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Extracted Draft Preview (upgraded to full Editable Confirmation & Save in Phase 5) */}
      {draft && (
        <Card>
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Step 2: Extracted Lab Values ({draft.tests.length} rows)</CardTitle>
              <CardDescription>
                Lab: {draft.labName || "Not detected"} · Date: {draft.reportDate}
                {draft.droppedCount > 0
                  ? ` · ${draft.droppedCount} non-numeric row(s) skipped`
                  : ""}
              </CardDescription>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={handleReset}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Upload Another
            </Button>
          </CardHeader>
          <CardContent>
            {draft.tests.length === 0 ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                No numeric test rows were detected in this file. Please try a
                clearer, brighter photo of the results table.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-600">
                      <th className="py-2.5 pr-4">Test Name</th>
                      <th className="py-2.5 pr-4">Value</th>
                      <th className="py-2.5 pr-4">Unit</th>
                      <th className="py-2.5 pr-4">Printed Range</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {draft.tests.map((row) => (
                      <tr key={row.id}>
                        <td className="py-2.5 pr-4 font-medium text-slate-900">
                          {row.displayName}
                        </td>
                        <td className="py-2.5 pr-4 font-semibold text-slate-900">
                          {row.value}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-600">
                          {row.unit || "—"}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-600">
                          {row.refLow || row.refHigh
                            ? `${row.refLow || "—"} to ${row.refHigh || "—"}`
                            : "No range on report"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
