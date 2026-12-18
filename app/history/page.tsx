import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Person } from "@/models/Person";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { HistoryView } from "@/components/HistoryView";

export const metadata = {
  title: "Report History — LabLens AI",
  description:
    "Search, filter, reopen, or delete your saved lab reports.",
};

export default async function HistoryPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  await connectDB();
  const persons = await Person.find({ userId: user.id })
    .sort({ isDefault: -1, createdAt: 1 })
    .lean();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-6 space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Report History
          </h1>
          <p className="text-sm text-slate-600">
            Search past lab reports by lab name, date range, or person profile.
          </p>
        </div>

        <HistoryView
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
