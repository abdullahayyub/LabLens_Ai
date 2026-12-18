import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Person } from "@/models/Person";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { TrendChartsView } from "@/components/TrendChartsView";

export const metadata = {
  title: "Trend Charts — LabLens AI",
  description:
    "Track how individual lab tests change over time alongside the printed reference range.",
};

export default async function ChartsPage() {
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

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-6 space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Lab Trend Charts
          </h1>
          <p className="text-sm text-slate-600">
            Choose a person profile and a test to see how your values change
            across reports. Only readings with matching units are plotted on the
            same chart.
          </p>
        </div>

        <DisclaimerBanner className="mb-6" />

        <TrendChartsView
          persons={persons.map((p) => ({
            id: p._id.toString(),
            label: p.label,
          }))}
        />
      </main>

      <SiteFooter />
    </div>
  );
}
