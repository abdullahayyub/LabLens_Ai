import Link from "next/link";
import {
  Camera,
  CheckCircle2,
  FileSearch,
  Languages,
  LineChart,
  Lock,
  ShieldAlert,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="flex-1">
        {/* Hero section — explains LabLens AI in under 10 seconds */}
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
            <DisclaimerBanner className="mb-8" />

            <div className="max-w-3xl space-y-5">
              <Badge variant="default">English &amp; اردو Lab Report Explainer</Badge>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl leading-tight">
                Understand your lab report before your doctor visit.
              </h1>
              <p className="text-base text-slate-600 sm:text-lg leading-relaxed">
                Upload a phone photo or PDF of your CBC, lipid profile, HbA1c,
                LFT, RFT, thyroid, or vitamin D report. LabLens AI extracts your
                values, highlights out-of-range results using your lab&apos;s own
                reference ranges, writes clear explanations in{" "}
                <strong className="font-semibold text-slate-800">English or Urdu</strong>,
                and tracks trends over time.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="#how-it-works"
                  className={buttonVariants({ variant: "default", size: "lg" })}
                >
                  See How It Works
                </Link>
                <Link
                  href="/privacy"
                  className={buttonVariants({ variant: "outline", size: "lg" })}
                >
                  Read Our Privacy Guarantee
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 3-Step Pipeline Overview */}
        <section id="how-it-works" className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="mb-8 max-w-2xl space-y-2">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Built for accuracy, safety, and clarity
            </h2>
            <p className="text-base text-slate-600">
              Every report passes through a verified multi-step pipeline — you
              always confirm your numbers before anything is saved.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                  <Camera className="h-5 w-5" aria-hidden="true" />
                </span>
                <CardTitle>1. Snap or Upload</CardTitle>
                <CardDescription>
                  Upload a JPG, PNG, or PDF (up to 4 MB). Images are compressed
                  right in your browser and never stored on our servers.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                </span>
                <CardTitle>2. Review &amp; Confirm</CardTitle>
                <CardDescription>
                  Vision AI reads test names, values, units, and printed ranges.
                  You verify or fix any row before flags are computed by code.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                  <Languages className="h-5 w-5" aria-hidden="true" />
                </span>
                <CardTitle>3. Plain-Language Guide</CardTitle>
                <CardDescription>
                  Get calm, non-diagnostic explanations in English or{" "}
                  <span className="font-urdu text-base" dir="rtl">
                    اردو
                  </span>{" "}
                  plus 5–8 practical questions to take to your appointment.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </section>

        {/* Safety & Privacy Pillars */}
        <section className="border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
            <div className="grid gap-5 sm:grid-cols-2">
              <Card className="border-slate-200 bg-slate-50/50">
                <CardHeader>
                  <div className="flex items-center gap-2.5">
                    <ShieldAlert className="h-5 w-5 text-teal-700" aria-hidden="true" />
                    <CardTitle>Deterministic Flags, Zero Diagnoses</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-slate-600 leading-relaxed">
                  <p>
                    Low, Normal, and High flags are computed strictly by code
                    against the reference range printed on your report — never
                    guessed by AI.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Badge variant="normal">Normal</Badge>
                    <Badge variant="high">High (Amber)</Badge>
                    <Badge variant="low">Low (Blue)</Badge>
                    <Badge variant="neutral">No range on report</Badge>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-slate-200 bg-slate-50/50">
                <CardHeader>
                  <div className="flex items-center gap-2.5">
                    <Lock className="h-5 w-5 text-teal-700" aria-hidden="true" />
                    <CardTitle>Privacy by Design</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-slate-600 leading-relaxed">
                  <p>
                    We never extract or send patient names, CNIC, phone numbers,
                    or addresses to AI. Original files are discarded in memory
                    right after extraction.
                  </p>
                  <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-teal-800 pt-1">
                    <span className="inline-flex items-center gap-1">
                      <FileSearch className="h-3.5 w-3.5" aria-hidden="true" />
                      No files stored
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <LineChart className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete reports or account anytime
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
