import React from "react";
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { AnimatedCard, FlagPill, SceneShell } from "../components";
import { COLORS, FONT_MONO, FONT_URDU } from "../theme";

/**
 * SCENE 1: Title & Problem Statement (Pakistan adults & caregivers)
 */
export const Scene1TitleProblem = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const heroIn = spring({ frame, fps, config: { damping: 18, stiffness: 90 } });

  const painPoints = [
    {
      badge: "Dense Abbreviations",
      title: "Hb, TLC, SGPT, TSH, HbA1c",
      desc: "Medical jargon & differing lab units leave patients guessing before appointments.",
    },
    {
      badge: "Language Barrier",
      title: "English-Only Lab Tables",
      desc: "Elderly parents and family caregivers in Pakistan need clear explanations in Urdu or simple English.",
    },
    {
      badge: "Online Panic & Privacy Risks",
      title: "Generic Chatbots & Search",
      desc: "Uploading raw photos exposes CNIC/phone/names and risks unsafe diagnoses or invented ranges.",
    },
  ];

  return (
    <SceneShell chapter="The Problem" stepIndex={1}>
      <div style={{ display: "flex", gap: 48, alignItems: "center" }}>
        <div
          style={{
            flex: 1.15,
            opacity: heroIn,
            transform: `translateY(${interpolate(heroIn, [0, 1], [24, 0])}px)`,
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              padding: "8px 18px",
              borderRadius: 999,
              backgroundColor: COLORS.tealSoft,
              border: `1px solid ${COLORS.tealBorder}`,
              color: COLORS.tealDark,
              fontSize: 17,
              fontWeight: 700,
              marginBottom: 22,
            }}
          >
            Introduction to AI · Full-Stack Semester Project
          </div>

          <h1
            style={{
              fontSize: 68,
              lineHeight: 1.08,
              fontWeight: 800,
              letterSpacing: "-0.03em",
              margin: "0 0 22px",
            }}
          >
            LabLens <span style={{ color: COLORS.teal }}>AI</span>
          </h1>
          <p
            style={{
              fontSize: 28,
              lineHeight: 1.45,
              color: COLORS.muted,
              margin: "0 0 28px",
            }}
          >
            Plain-language AI lab report explainer in{" "}
            <strong style={{ color: COLORS.ink }}>English &amp;{" "}
              <span style={{ fontFamily: FONT_URDU }}>اردو</span>
            </strong>{" "}
            — built for adults and caregivers in Pakistan.
          </p>

          <div
            style={{
              display: "flex",
              gap: 14,
              flexWrap: "wrap",
              fontSize: 17,
              fontWeight: 600,
              color: COLORS.tealDark,
            }}
          >
            {["Next.js 16 App Router", "MongoDB Atlas", "Gemini Vision", "Vercel Live"].map(
              (tag) => (
                <span
                  key={tag}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 10,
                    backgroundColor: "#ffffff",
                    border: `1px solid ${COLORS.border}`,
                  }}
                >
                  {tag}
                </span>
              )
            )}
          </div>
        </div>

        <div style={{ flex: 0.95, display: "flex", flexDirection: "column", gap: 20 }}>
          {painPoints.map((item, idx) => (
            <AnimatedCard key={item.title} delay={25 + idx * 24} style={{ padding: "24px 28px" }}>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: COLORS.teal,
                  marginBottom: 6,
                }}
              >
                {item.badge}
              </div>
              <div style={{ fontSize: 23, fontWeight: 700, marginBottom: 6 }}>
                {item.title}
              </div>
              <div style={{ fontSize: 17, color: COLORS.muted, lineHeight: 1.45 }}>
                {item.desc}
              </div>
            </AnimatedCard>
          ))}
        </div>
      </div>
    </SceneShell>
  );
};

/**
 * SCENE 2: Solution Overview, Mandatory Disclaimer & Privacy by Design
 */
export const Scene2SolutionPrivacy = () => {
  const pillars = [
    {
      num: "01",
      title: "Zero Files Stored",
      body: "Uploaded JPG, PNG, and PDF files are processed strictly in serverless memory and immediately discarded.",
    },
    {
      num: "02",
      title: "Zero Patient PII Extracted",
      body: "Names, CNIC numbers, MR#, phone numbers, addresses, and ages are explicitly ignored by Vision AI.",
    },
    {
      num: "03",
      title: "Deterministic Ranges Only",
      body: "Uses ONLY the reference ranges printed on your report. Missing ranges are marked 'No range on report' — never invented.",
    },
    {
      num: "04",
      title: "Full User Control",
      body: "Strict userId isolation on every database query, single-report delete, and one-click permanent account deletion.",
    },
  ];

  return (
    <SceneShell chapter="Safety & Privacy by Design" stepIndex={2}>
      <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
        {/* Mandatory Educational Disclaimer Banner */}
        <AnimatedCard
          delay={5}
          style={{
            backgroundColor: COLORS.tealSoft,
            border: `2px solid ${COLORS.tealBorder}`,
            padding: "20px 28px",
            display: "flex",
            alignItems: "center",
            gap: 18,
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: "50%",
              backgroundColor: COLORS.teal,
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 800,
              fontSize: 22,
              flexShrink: 0,
            }}
          >
            i
          </div>
          <div style={{ fontSize: 22, color: COLORS.tealDark, lineHeight: 1.4 }}>
            <strong>Educational tool only:</strong> This tool explains lab values
            in general terms. It does not diagnose, treat, or replace your doctor.
          </div>
        </AnimatedCard>

        <div>
          <h2 style={{ fontSize: 44, fontWeight: 800, margin: "0 0 8px", letterSpacing: "-0.02em" }}>
            Calm, trustworthy clinical literacy — without exposing identity
          </h2>
          <p style={{ fontSize: 21, color: COLORS.muted, margin: 0 }}>
            Every architectural decision prioritizes patient safety, non-diagnostic language, and data minimization.
          </p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 22 }}>
          {pillars.map((p, idx) => (
            <AnimatedCard key={p.num} delay={22 + idx * 18} style={{ padding: "26px 30px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 10 }}>
                <span
                  style={{
                    fontFamily: FONT_MONO,
                    fontSize: 16,
                    fontWeight: 800,
                    color: COLORS.teal,
                    backgroundColor: COLORS.tealSoft,
                    padding: "4px 10px",
                    borderRadius: 8,
                  }}
                >
                  {p.num}
                </span>
                <span style={{ fontSize: 24, fontWeight: 700 }}>{p.title}</span>
              </div>
              <p style={{ fontSize: 18, color: COLORS.muted, margin: 0, lineHeight: 1.5 }}>
                {p.body}
              </p>
            </AnimatedCard>
          ))}
        </div>
      </div>
    </SceneShell>
  );
};

/**
 * SCENE 3: Upload, Client Compression & Vision AI Extraction (Call 1)
 */
export const Scene3UploadExtract = () => {
  const frame = useCurrentFrame();
  // Animated laser scan line sweeping down the synthetic report image
  const scanPct = ((frame * 1.4) % 100);

  const jsonPreview = `{
  "reportDate": "2026-08-12",
  "labName": "Indus Synthetic Diagnostics",
  "tests": [
    { "name": "Hemoglobin", "value": 14.2, "unit": "g/dL", "refLow": 13.0, "refHigh": 17.0 },
    { "name": "WBC Count",  "value": 7.4,  "unit": "10^9/L", "refLow": 4.0, "refHigh": 11.0 },
    { "name": "Platelets",  "value": 245000, "unit": "/cmm", "refLow": 150000, "refHigh": 450000 },
    { "name": "MCV",        "value": 88.5, "unit": "fL", "refLow": 80.0, "refHigh": 100.0 }
  ]
}`;

  const steps = [
    "1. Auth.js (bcrypt cost 10) + 5-fail/15m Login Rate Limit",
    "2. Browser <canvas> Resize ≤ 1280px JPEG Compression",
    "3. Server Checks JPG/PNG/PDF ≤ 4 MB, PDF ≤ 3 Pages, 5/Day Quota",
    "4. Isolated lib/ai.ts -> Gemini Vision -> Zod + Alias Normalization",
  ];

  return (
    <SceneShell chapter="Pipeline Steps 1–5 · Upload & Vision Extract" stepIndex={3}>
      <div style={{ display: "flex", gap: 40, alignItems: "stretch" }}>
        {/* Left: Synthetic Lab Report with animated scan bar */}
        <AnimatedCard
          delay={8}
          style={{
            flex: 0.95,
            padding: 24,
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 18, fontWeight: 700 }}>
              Synthetic Lab Report Input
            </span>
            <span
              style={{
                fontSize: 14,
                fontWeight: 700,
                padding: "4px 12px",
                borderRadius: 999,
                backgroundColor: COLORS.tealSoft,
                color: COLORS.tealDark,
              }}
            >
              Compressed in RAM · Never Saved
            </span>
          </div>

          <div
            style={{
              position: "relative",
              borderRadius: 12,
              overflow: "hidden",
              border: `1px solid ${COLORS.border}`,
              backgroundColor: "#fff",
              flex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Img
              src={staticFile("assets/sample-report.jpg")}
              style={{ width: "100%", height: "auto", objectFit: "contain" }}
            />
            {/* Animated teal scanner line */}
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: `${scanPct}%`,
                height: 4,
                backgroundColor: COLORS.teal,
                boxShadow: "0 0 18px 4px rgba(15, 118, 110, 0.55)",
              }}
            />
          </div>
          <div style={{ fontSize: 14, color: COLORS.muted }}>
            Dummy header PII (Name, CNIC, Phone) is strictly excluded from extraction.
          </div>
        </AnimatedCard>

        {/* Right: Pipeline Checklist + Structured JSON Output */}
        <div style={{ flex: 1.15, display: "flex", flexDirection: "column", gap: 18 }}>
          <h2 style={{ fontSize: 38, fontWeight: 800, margin: 0 }}>
            Vision AI Call 1 → Verified Structured JSON
          </h2>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {steps.map((s, idx) => (
              <AnimatedCard
                key={s}
                delay={18 + idx * 14}
                style={{
                  padding: "13px 18px",
                  fontSize: 18,
                  fontWeight: 600,
                  color: COLORS.ink,
                }}
              >
                {s}
              </AnimatedCard>
            ))}
          </div>

          <AnimatedCard
            delay={75}
            style={{
              backgroundColor: "#0f172a",
              color: "#e2e8f0",
              padding: "20px 24px",
              fontFamily: FONT_MONO,
              fontSize: 15,
              lineHeight: 1.55,
              flex: 1,
              border: "none",
            }}
          >
            <div style={{ color: "#5eead4", fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
              POST /api/reports/extract · Zod-Verified Draft (Not Saved Yet)
            </div>
            <pre style={{ margin: 0, whiteSpace: "pre-wrap" }}>{jsonPreview}</pre>
          </AnimatedCard>
        </div>
      </div>
    </SceneShell>
  );
};

/**
 * SCENE 4: Human Confirmation Table & Deterministic Flagging + Critical Banner
 */
export const Scene4ConfirmAndFlags = () => {
  const frame = useCurrentFrame();
  const showCritical = frame > 480;

  const rows = [
    { name: "Hemoglobin (Hb)", val: "14.2", unit: "g/dL", range: "13.0 – 17.0", flag: "normal", key: "hemoglobin" },
    { name: "HbA1c", val: "6.8", unit: "%", range: "4.0 – 5.6", flag: "high", key: "hba1c" },
    { name: "Vitamin D (25-OH)", val: "18.5", unit: "ng/mL", range: "30.0 – 100.0", flag: "low", key: "vitamin_d" },
    { name: "Random Blood Sugar", val: "162", unit: "mg/dL", range: "No range printed", flag: "no_range", key: "random_glucose" },
  ];

  return (
    <SceneShell chapter="Pipeline Steps 6–7 · Human Confirm & Code Flags" stepIndex={4}>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <h2 style={{ fontSize: 42, fontWeight: 800, margin: "0 0 8px" }}>
              Human-in-the-Loop Confirmation + Deterministic Flags
            </h2>
            <p style={{ fontSize: 20, color: COLORS.muted, margin: 0 }}>
              Users verify or edit every row before saving. Flags are computed strictly in{" "}
              <code style={{ fontFamily: FONT_MONO, color: COLORS.tealDark }}>lib/flags.ts</code> — NEVER by the LLM.
            </p>
          </div>
          <div
            style={{
              padding: "10px 18px",
              borderRadius: 12,
              backgroundColor: COLORS.normalBg,
              border: `1px solid ${COLORS.normalBorder}`,
              color: COLORS.normalText,
              fontWeight: 700,
              fontSize: 16,
            }}
          >
            Edit Tracker: 1 / 20 fields corrected (95.0%)
          </div>
        </div>

        {/* Editable Table Mockup */}
        <AnimatedCard delay={12} style={{ padding: "24px 28px" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 19 }}>
            <thead>
              <tr
                style={{
                  borderBottom: `2px solid ${COLORS.border}`,
                  textAlign: "left",
                  fontSize: 14,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: COLORS.muted,
                }}
              >
                <th style={{ padding: "10px 12px" }}>Confirmed Test</th>
                <th style={{ padding: "10px 12px" }}>Canonical Key</th>
                <th style={{ padding: "10px 12px" }}>Value &amp; Unit</th>
                <th style={{ padding: "10px 12px" }}>Printed Range</th>
                <th style={{ padding: "10px 12px" }}>Code-Computed Flag</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, idx) => (
                <tr
                  key={r.key}
                  style={{
                    borderBottom: idx < rows.length - 1 ? `1px solid #f1f5f9` : "none",
                  }}
                >
                  <td style={{ padding: "16px 12px", fontWeight: 700 }}>{r.name}</td>
                  <td
                    style={{
                      padding: "16px 12px",
                      fontFamily: FONT_MONO,
                      fontSize: 15,
                      color: COLORS.tealDark,
                    }}
                  >
                    {r.key}
                  </td>
                  <td style={{ padding: "16px 12px", fontWeight: 700 }}>
                    {r.val} <span style={{ fontWeight: 500, color: COLORS.muted }}>{r.unit}</span>
                  </td>
                  <td style={{ padding: "16px 12px", color: COLORS.muted }}>{r.range}</td>
                  <td style={{ padding: "16px 12px" }}>
                    <FlagPill flag={r.flag} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </AnimatedCard>

        {/* Rule-Based Critical Banner Demo */}
        <AnimatedCard
          delay={showCritical ? 0 : 90}
          style={{
            backgroundColor: COLORS.criticalBg,
            border: `2px solid ${COLORS.criticalBorder}`,
            padding: "20px 28px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 20,
          }}
        >
          <div>
            <div
              style={{
                fontSize: 14,
                fontWeight: 800,
                textTransform: "uppercase",
                color: COLORS.criticalText,
                letterSpacing: "0.06em",
                marginBottom: 4,
              }}
            >
              Fixed Rule-Based Critical Trigger (&gt;50% Beyond Bound or Printed Critical Marker)
            </div>
            <div style={{ fontSize: 21, fontWeight: 700, color: COLORS.criticalText }}>
              &ldquo;One or more values are significantly outside the reference range. Please contact your doctor promptly.&rdquo;
            </div>
          </div>
          <span
            style={{
              fontFamily: FONT_MONO,
              fontSize: 14,
              padding: "6px 12px",
              borderRadius: 8,
              backgroundColor: "#ffffff",
              color: COLORS.criticalText,
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            CRITICAL_BANNER_TEXT
          </span>
        </AnimatedCard>
      </div>
    </SceneShell>
  );
};
