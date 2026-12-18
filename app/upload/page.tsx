import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getDailyUsage } from "@/lib/usage";
import { Person } from "@/models/Person";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { UploadReportFlow } from "@/components/UploadReportFlow";

export const metadata = {
  title: "Upload Lab Report — LabLens AI",
  description:
    "Upload a photo or PDF of your lab report to extract values, verify them, and receive plain-language explanations.",
};

export default async function UploadPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  await connectDB();

  let persons = await Person.find({ userId: user.id })
    .sort({ isDefault: -1, createdAt: 1 })
    .lean();

  if (persons.length === 0) {
    const created = await Person.create({
      userId: user.id,
      label: "Me",
      isDefault: true,
    });
    persons = [created.toObject()];
  }

  const usage = await getDailyUsage(user.id);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-6 space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Upload a Lab Report
          </h1>
          <p className="text-sm text-slate-600">
            Snap a clear photo or upload a PDF (up to 4 MB, max 3 pages). Your
            file is processed in memory and never stored.
          </p>
        </div>

        <DisclaimerBanner className="mb-6" />

        <UploadReportFlow
          initialUsage={usage}
          persons={persons.map((p) => ({
            id: p._id.toString(),
            label: p.label,
            isDefault: Boolean(p.isDefault),
          }))}
          userLanguage={user.language}
        />
      </main>

      <SiteFooter />
    </div>
  );
}
