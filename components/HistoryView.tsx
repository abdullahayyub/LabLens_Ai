"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ReportSummaryItem {
  id: string;
  personId: string;
  personLabel: string;
  reportDate: string;
  labName: string;
  summary: string;
  criticalBanner: boolean;
  totalTests: number;
  flaggedTests: number;
}

interface PaginationState {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface HistoryViewProps {
  persons: Array<{ id: string; label: string }>;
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

export function HistoryView({ persons }: HistoryViewProps) {
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [personId, setPersonId] = useState("");
  const [page, setPage] = useState(1);

  const [reports, setReports] = useState<ReportSummaryItem[]>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    page: 1,
    limit: 8,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("limit", "8");
      if (search.trim()) params.set("search", search.trim());
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      if (personId) params.set("personId", personId);

      const res = await fetch(`/api/reports?${params.toString()}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Unable to load your reports.");
        setLoading(false);
        return;
      }

      setReports(data.reports ?? []);
      setPagination(
        data.pagination ?? { page: 1, limit: 8, total: 0, totalPages: 1 }
      );
    } catch {
      setError("Network error while loading your history. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [page, search, from, to, personId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchReports();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchReports]);

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/reports/${id}`, { method: "DELETE" });
      if (res.ok) {
        setConfirmDeleteId(null);
        void fetchReports();
      } else {
        setError("Could not delete this report. Please try again.");
      }
    } catch {
      setError("Network error while deleting this report.");
    } finally {
      setDeletingId(null);
    }
  }

  function handleClearFilters() {
    setSearch("");
    setFrom("");
    setTo("");
    setPersonId("");
    setPage(1);
  }

  const hasFilters = Boolean(search || from || to || personId);

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <Card>
        <CardContent className="pt-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <Label htmlFor="history-search" className="text-xs">
                Search by lab name
              </Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <Input
                  id="history-search"
                  placeholder="e.g. Chughtai, Aga Khan..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  className="h-10 pl-9"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="history-from" className="text-xs">
                From date
              </Label>
              <Input
                id="history-from"
                type="date"
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value);
                  setPage(1);
                }}
                className="h-10"
              />
            </div>

            <div>
              <Label htmlFor="history-to" className="text-xs">
                To date
              </Label>
              <Input
                id="history-to"
                type="date"
                value={to}
                onChange={(e) => {
                  setTo(e.target.value);
                  setPage(1);
                }}
                className="h-10"
              />
            </div>

            <div>
              <Label htmlFor="history-person" className="text-xs">
                Person profile
              </Label>
              <select
                id="history-person"
                value={personId}
                onChange={(e) => {
                  setPersonId(e.target.value);
                  setPage(1);
                }}
                className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              >
                <option value="">All profiles</option>
                {persons.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {hasFilters && (
            <div className="mt-3 flex justify-end">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearFilters}
              >
                Clear filters
              </Button>
            </div>
          )}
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

      {/* Loading Skeleton */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="h-4 w-48 rounded bg-slate-200" />
              <div className="mt-3 h-3 w-full max-w-md rounded bg-slate-100" />
              <div className="mt-2 h-3 w-32 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : reports.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-700">
              <FileText className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="text-lg font-semibold text-slate-900">
              {hasFilters ? "No matching reports found" : "No lab reports saved yet"}
            </h2>
            <p className="mt-1 max-w-md text-sm text-slate-600">
              {hasFilters
                ? "Try clearing your search or widening the date range."
                : "Upload your first lab report photo or PDF to get plain-language explanations and track changes over time."}
            </p>
            <div className="mt-5">
              {hasFilters ? (
                <Button variant="outline" onClick={handleClearFilters}>
                  Clear Filters
                </Button>
              ) : (
                <Link
                  href="/upload"
                  className={buttonVariants({ variant: "default" })}
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  Upload Lab Report
                </Link>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="space-y-3">
            {reports.map((rep) => (
              <Card key={rep.id} className="hover:border-teal-300 transition-colors">
                <CardContent className="flex flex-col gap-4 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/reports/${rep.id}`}
                        className="text-base font-bold text-slate-900 hover:text-teal-700 truncate"
                      >
                        {rep.labName || "Lab Report"}
                      </Link>
                      <Badge variant="default">{rep.personLabel}</Badge>
                      {rep.criticalBanner && (
                        <Badge variant="critical">
                          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                          Critical notice
                        </Badge>
                      )}
                      {rep.flaggedTests > 0 ? (
                        <Badge variant="high">
                          {rep.flaggedTests} out of range
                        </Badge>
                      ) : (
                        <Badge variant="normal">All in range</Badge>
                      )}
                    </div>

                    <p className="text-xs text-slate-500">
                      {formatDate(rep.reportDate)} · {rep.totalTests} test
                      {rep.totalTests === 1 ? "" : "s"}
                    </p>

                    {rep.summary && (
                      <p className="line-clamp-2 text-sm text-slate-600">
                        {rep.summary}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                      href={`/reports/${rep.id}`}
                      className={buttonVariants({ variant: "secondary", size: "sm" })}
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      Open
                    </Link>

                    {confirmDeleteId === rep.id ? (
                      <div className="flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1">
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={deletingId === rep.id}
                          onClick={() => handleDelete(rep.id)}
                          className="h-7 px-2 text-xs"
                        >
                          {deletingId === rep.id ? "..." : "Confirm"}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setConfirmDeleteId(null)}
                          className="h-7 px-2 text-xs"
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Delete ${rep.labName || "report"}`}
                        onClick={() => setConfirmDeleteId(rep.id)}
                        className="text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-slate-600">
                Showing page {pagination.page} of {pagination.totalPages} (
                {pagination.total} report{pagination.total === 1 ? "" : "s"})
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(pagination.totalPages, p + 1))
                  }
                >
                  Next
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
