import Link from "next/link";
import { ArrowLeft, Database, EyeOff, ShieldCheck, Trash2 } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = {
  title: "Privacy & Data Policy — LabLens AI",
  description:
    "Learn exactly what LabLens AI stores, what it never collects, and how you can delete individual reports or your entire account.",
};

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6 sm:py-12">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:text-teal-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Home
        </Link>

        <div className="space-y-3 mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Privacy &amp; Data Policy
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            LabLens AI is designed with <strong>privacy by design</strong> so you
            can understand lab values without exposing personal medical
            identifiers.
          </p>
        </div>

        <DisclaimerBanner className="mb-8" />

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2.5">
                <EyeOff className="h-5 w-5 text-teal-700" aria-hidden="true" />
                <CardTitle>What we NEVER collect or store</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="text-sm text-slate-700 leading-relaxed">
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  <strong>No original photos or PDFs stored:</strong> Uploaded
                  files are processed in server memory to extract numeric test
                  rows and immediately discarded.
                </li>
                <li>
                  <strong>No patient identity fields:</strong> Our extraction
                  pipeline explicitly ignores patient name, CNIC/ID numbers,
                  phone numbers, addresses, and age.
                </li>
                <li>
                  <strong>No PII sent to explanation AI:</strong> Only your
                  confirmed test name, numeric value, unit, printed reference
                  range, and code-computed flag are sent to generate
                  explanations.
                </li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2.5">
                <Database className="h-5 w-5 text-teal-700" aria-hidden="true" />
                <CardTitle>What we store and why</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="text-sm text-slate-700 leading-relaxed">
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  <strong>Account details:</strong> Your display name, email
                  address, language preference (English/Urdu), and a bcrypt-hashed
                  password (we never store or log plain-text passwords).
                </li>
                <li>
                  <strong>Confirmed lab values &amp; explanations:</strong> Only
                  the rows you review and confirm, along with computed flags,
                  plain-language explanations, doctor questions, report date, and
                  optional lab name — so you can view history and trend charts
                  over time.
                </li>
                <li>
                  <strong>Quality &amp; safety counters:</strong> Anonymous edit
                  counts (how many extracted fields you corrected), optional
                  feedback ratings, daily upload counts (for fair usage limits),
                  and login attempt counters (for brute-force protection).
                </li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 text-teal-700" aria-hidden="true" />
                <CardTitle>How your data is protected</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="text-sm text-slate-700 leading-relaxed">
              <p>
                Every API request checks your authenticated session and filters
                database queries by your unique user ID. Another user cannot
                view, modify, or delete your reports even by guessing a report
                ID. All API secrets stay strictly in server-side environment
                variables.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2.5">
                <Trash2 className="h-5 w-5 text-teal-700" aria-hidden="true" />
                <CardTitle>How to delete your data</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="text-sm text-slate-700 leading-relaxed space-y-2">
              <p>
                <strong>Delete a single report:</strong> Open any report in your
                History and click <em>Delete Report</em> to permanently remove
                the report, all of its test results, and its feedback.
              </p>
              <p>
                <strong>Delete your entire account:</strong> Visit{" "}
                <em>Settings → Delete Account</em> to permanently erase your
                account, all person profiles, all saved reports, test results,
                feedback, and usage records from our database.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
