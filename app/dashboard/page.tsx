import Link from "next/link";
import { redirect } from "next/navigation";
import { FileText, ShieldCheck, Upload, User } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Report } from "@/models/Report";
import { Person } from "@/models/Person";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

/**
 * Protected Dashboard page.
 * Verifies authentication server-side AND queries MongoDB strictly scoped by `user.id`.
 * Full analytics, charts, and upload CTA will expand across Phases 4–8.
 */
export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  let reportCount = 0;
  let profileCount = 0;
  let dbError: string | null = null;

  try {
    await connectDB();
    [reportCount, profileCount] = await Promise.all([
      Report.countDocuments({ userId: user.id }),
      Person.countDocuments({ userId: user.id }),
    ]);
  } catch (err) {
    console.error("Dashboard DB error:", err instanceof Error ? err.message : err);
    dbError = "Unable to load your saved records right now. Please try refreshing.";
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <DisclaimerBanner className="mb-6" />

        <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Welcome, {user.name}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Signed in as {user.email} · Preferred language:{" "}
              <strong>{user.language === "ur" ? "Urdu (اردو)" : "English"}</strong>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge variant="default">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Private Account
            </Badge>
            <Link
              href="/upload"
              className={buttonVariants({ variant: "default", size: "default" })}
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Upload Lab Report
            </Link>
          </div>
        </div>

        {dbError && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
          >
            {dbError}
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardDescription>Saved Reports</CardDescription>
                <FileText className="h-4 w-4 text-teal-700" aria-hidden="true" />
              </div>
              <CardTitle className="text-3xl font-bold">{reportCount}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-600">
              {reportCount === 0
                ? "No lab reports saved yet."
                : `${reportCount} report${reportCount === 1 ? "" : "s"} stored privately in your account.`}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardDescription>Person Profiles</CardDescription>
                <User className="h-4 w-4 text-teal-700" aria-hidden="true" />
              </div>
              <CardTitle className="text-3xl font-bold">{profileCount}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-600">
              Separate profiles ensure lab trends never mix across family members.
            </CardContent>
          </Card>

          <Card className="sm:col-span-2 lg:col-span-1">
            <CardHeader>
              <CardDescription>Daily Upload Allowance</CardDescription>
              <CardTitle className="text-3xl font-bold">5 / day</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-600">
              Enforced server-side before AI extraction to keep the service fast and reliable.
            </CardContent>
          </Card>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
