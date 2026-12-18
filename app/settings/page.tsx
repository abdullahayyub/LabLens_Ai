import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { Person } from "@/models/Person";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { SettingsView } from "@/components/SettingsView";

export const metadata = {
  title: "Settings & Privacy Controls — LabLens AI",
};

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  await connectDB();

  const [dbUser, persons] = await Promise.all([
    User.findById(user.id).select("name email language").lean(),
    Person.find({ userId: user.id })
      .sort({ isDefault: -1, createdAt: 1 })
      .lean(),
  ]);

  if (!dbUser) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-6 space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Profile &amp; Settings
          </h1>
          <p className="text-sm text-slate-600">
            Manage your language preference, family person profiles, password,
            and account privacy controls.
          </p>
        </div>

        <SettingsView
          initialProfile={{
            name: dbUser.name,
            email: dbUser.email,
            language: dbUser.language === "ur" ? "ur" : "en",
          }}
          initialPersons={persons.map((p) => ({
            id: p._id.toString(),
            label: p.label,
            isDefault: Boolean(p.isDefault),
          }))}
        />
      </main>

      <SiteFooter />
    </div>
  );
}
