import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Noto_Naskh_Arabic } from "next/font/google";
import { AuthSessionProvider } from "@/components/AuthSessionProvider";
import "./globals.css";

// Primary UI font — crisp, friendly, high readability for medical numbers & tables
const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-sans-latin",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

// Urdu-capable font — clear Arabic/Urdu script rendering on mobile and desktop
const notoNaskhArabic = Noto_Naskh_Arabic({
  variable: "--font-urdu-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "LabLens AI — Plain-Language Lab Report Explainer",
  description:
    "Upload a photo or PDF of your lab report to extract values, spot out-of-range results, read plain-language explanations in English or Urdu, and prepare questions for your doctor.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${notoNaskhArabic.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <AuthSessionProvider>{children}</AuthSessionProvider>
      </body>
    </html>
  );
}
