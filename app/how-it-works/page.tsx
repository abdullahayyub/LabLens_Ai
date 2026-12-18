import Link from "next/link";
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Cpu,
  Database,
  Languages,
  LineChart,
  ShieldCheck,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = {
  title: "How LabLens AI Works — Architecture & Safety Pipeline",
  description:
    "Step-by-step walkthrough of the LabLens AI multi-step pipeline, deterministic flagging, safety verification, and privacy architecture.",
};

const PIPELINE_STEPS = [
  {
    step: "1. Upload & Validate",
    icon: Camera,
    detail:
      "You upload a JPG, PNG, or PDF (max 4 MB, up to 3 pages). Your browser resizes photos to max 1280 px before upload, and the server checks login status and the 5-report daily limit before calling any AI.",
  },
  {
    step: "2. Vision AI Extraction (Call 1)",
    icon: Cpu,
    detail:
      "A vision-capable AI reads the report in memory and extracts ONLY test names, numeric values, units, and printed reference ranges into strict JSON. Patient names, CNIC, phone, address, and age are explicitly ignored. The file is immediately discarded.",
  },
  {
    step: "3. Verify & Normalize",
    icon: ShieldCheck,
    detail:
      "Every extracted row is validated with Zod, numeric strings are coerced, non-numeric rows are dropped, and lab abbreviations (like Hb / Haemoglobin / SGPT) are mapped to canonical keys via lib/testAliases.ts.",
  },
  {
    step: "4. Human Confirmation",
    icon: CheckCircle2,
    detail:
      "Before anything is saved, you review every row in an editable table. You can fix OCR errors, add missed tests, or remove extra rows. Your edit count is recorded to measure real-world extraction accuracy.",
  },
  {
    step: "5. Deterministic Flags & Trends",
    icon: LineChart,
    detail:
      "Pure TypeScript code (lib/flags.ts & lib/trends.ts) computes Low / Normal / High / No-Range flags using ONLY the printed ranges, triggers the fixed critical banner if a value is >50% beyond a bound, and calculates trends when units match prior reports.",
  },
  {
    step: "6. Plain-Language & Urdu Explanations (Call 2)",
    icon: Languages,
    detail:
      "Only sanitized test values, flags, and trends (zero identity data, no image) are sent to generate educational explanations in English or Urdu plus 5–8 doctor questions. An automated safety scanner (lib/safety.ts) blocks diagnostic or dosage phrases.",
  },
  {
    step: "7. Private History Storage",
    icon: Database,
    detail:
      "Confirmed results and explanations are stored in MongoDB Atlas strictly scoped to your user account and person profile. You can delete individual reports or your entire account at any time.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 sm:py-12">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:text-teal-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Home
        </Link>

        <div className="mb-8 space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            How LabLens AI Works
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            LabLens AI combines vision extraction, human confirmation,
            deterministic medical-range math, and safety-checked language
            generation so AI never guesses your flags or diagnoses you.
          </p>
        </div>

        <DisclaimerBanner className="mb-8" />

        <div className="space-y-4">
          {PIPELINE_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.step}>
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <CardTitle className="text-lg">{item.step}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="text-sm text-slate-700 leading-relaxed">
                  {item.detail}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
