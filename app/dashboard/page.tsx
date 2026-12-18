import Link from "next/link";
import { redirect } from "next/navigation";
import { Upload } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { DashboardView } from "@/components/DashboardView";
import { buttonVariants } from "@/components/ui/button";

export const metadata = {
  title: "Dashboard — LabLens AI",
};

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <DisclaimerBanner className="mb-6" />

        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Welcome, {user.name}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {user.email} · Preferred language:{" "}
              <strong>{user.language === "ur" ? "Urdu (اردو)" : "English"}</strong>
            </p>
          </div>
          <Link
            href="/upload"
            className={buttonVariants({ variant: "default", size: "default" })}
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            Upload Lab Report
          </Link>
        </div>

        <DashboardView />
      </main>

      <SiteFooter />
    </div>
  );
}
