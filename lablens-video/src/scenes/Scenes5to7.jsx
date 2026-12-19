import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { AnimatedCard, FlagPill, SceneShell } from "../components";
import { COLORS, FONT_MONO, FONT_URDU } from "../theme";

/**
 * SCENE 5: Plain-Language English & Urdu Explanations + Automated Safety Scanner
 */
export const Scene5ExplanationsUrdu = () => {
  const frame = useCurrentFrame();
  // Smoothly switch preview between English and Urdu mid-scene
  const showUrdu = frame > 430;

  const questionsEn = [
    "My HbA1c is 6.8% — what follow-up test or lifestyle steps should we discuss?",
    "My Vitamin D is 18.5 ng/mL — do you recommend rechecking after a few months?",
    "Could temporary factors like fasting or hydration have affected these readings?",
    "How often should I repeat these routine baseline panels?",
    "What target range makes sense for my age and health history?",
  ];

  const questionsUr = [
    "میرا HbA1c 6.8% ہے — اس کے لیے ہمیں کون سے فالو اپ ٹیسٹ پر بات کرنی چاہیے؟",
    "میرا وٹامن ڈی 18.5 ng/mL ہے — کیا چند ماہ بعد دوبارہ ٹیسٹ کروانا مناسب رہے گا؟",
    "کیا فاسٹنگ یا پانی کی کمی جیسے عوامل ان نتائج پر اثر ڈال سکتے ہیں؟",
    "مجھے یہ بنیادی ٹیسٹ کتنے عرصے بعد دہرانے چاہئیں؟",
  ];

  return (
    <SceneShell chapter="Pipeline Steps 8–10 · Bilingual Explanations & Safety Scan" stepIndex={5}>
      <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h2 style={{ fontSize: 40, fontWeight: 800, margin: "0 0 6px" }}>
              AI Call 2: Calm English &amp; Urdu Explanations + Doctor Checklist
            </h2>
            <p style={{ fontSize: 19, color: COLORS.muted, margin: 0 }}>
              Only sanitized values, flags &amp; trends are sent (no images, no PII). Every response passes{" "}
              <code style={{ fontFamily: FONT_MONO, color: COLORS.tealDark }}>lib/safety.ts</code>.
            </p>
          </div>

          {/* Animated Language Toggle */}
          <div
            style={{
              display: "flex",
              padding: 5,
              borderRadius: 12,
              backgroundColor: "#ffffff",
              border: `2px solid ${COLORS.border}`,
              gap: 4,
            }}
          >
            <span
              style={{
                padding: "9px 22px",
                borderRadius: 9,
                fontWeight: 700,
                fontSize: 17,
                backgroundColor: !showUrdu ? COLORS.teal : "transparent",
                color: !showUrdu ? "#fff" : COLORS.muted,
              }}
            >
              English
            </span>
            <span
              style={{
                padding: "9px 22px",
                borderRadius: 9,
                fontWeight: 700,
                fontSize: 19,
                fontFamily: FONT_URDU,
                backgroundColor: showUrdu ? COLORS.teal : "transparent",
                color: showUrdu ? "#fff" : COLORS.muted,
              }}
            >
              اردو (Cached)
            </span>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1.15fr 0.85fr", gap: 24 }}>
          {/* Explanation Card */}
          <AnimatedCard delay={12} style={{ padding: "26px 30px", display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontSize: 24, fontWeight: 800 }}>HbA1c — 6.8 %</div>
                <div style={{ fontSize: 15, color: COLORS.muted }}>
                  Printed range: 4.0 – 5.6 % · Trend: Falling (prev 7.2 %)
                </div>
              </div>
              <FlagPill flag="high" />
            </div>

            {!showUrdu ? (
              <p style={{ fontSize: 20, lineHeight: 1.6, color: COLORS.ink, margin: 0 }}>
                HbA1c reflects average blood sugar over the past 2 to 3 months. Your reading
                is above the reference range printed on your report, though lower than your
                earlier reading of 7.2%. Common non-specific factors include dietary patterns,
                daily activity, and routine metabolic variations. Please discuss this result
                with your doctor.
              </p>
            ) : (
              <p
                dir="rtl"
                style={{
                  fontFamily: FONT_URDU,
                  fontSize: 25,
                  lineHeight: 2.0,
                  color: COLORS.ink,
                  margin: 0,
                  textAlign: "right",
                }}
              >
                HbA1c گزشتہ دو سے تین ماہ کے دوران اوسط بلڈ شوگر کو ظاہر کرتا ہے۔ آپ کا نتیجہ
                رپورٹ پر پرنٹ شدہ ریفرنس رینج سے زیادہ ہے، جبکہ پچھلے نتیجے (7.2%) کے مقابلے
                میں کم ہے۔ غذا، جسمانی سرگرمی اور دیگر عمومی عوامل اس پر اثر انداز ہو سکتے ہیں۔
                براہِ کرم اس بارے میں اپنے ڈاکٹر سے مشورہ کریں۔
              </p>
            )}

            {/* Safety Guard Strip */}
            <div
              style={{
                marginTop: "auto",
                padding: "14px 18px",
                borderRadius: 12,
                backgroundColor: COLORS.normalBg,
                border: `1px solid ${COLORS.normalBorder}`,
                fontSize: 15,
                fontWeight: 700,
                color: COLORS.normalText,
              }}
            >
              ✓ lib/safety.ts Verified: 0 diagnoses · 0 drug/dose patterns · 0 stop/start directives
            </div>
          </AnimatedCard>

          {/* Doctor Questions Checklist */}
          <AnimatedCard delay={24} style={{ padding: "26px 28px" }}>
            <div style={{ fontSize: 21, fontWeight: 800, marginBottom: 14 }}>
              {showUrdu ? "ڈاکٹر سے پوچھنے کے سوالات" : "Questions to Ask Your Doctor (5–8)"}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {(showUrdu ? questionsUr : questionsEn).map((q, i) => (
                <div
                  key={i}
                  dir={showUrdu ? "rtl" : "ltr"}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 12,
                    padding: "11px 14px",
                    borderRadius: 10,
                    backgroundColor: "#f8fafc",
                    border: `1px solid ${COLORS.border}`,
                    fontSize: showUrdu ? 19 : 16,
                    fontFamily: showUrdu ? FONT_URDU : undefined,
                    lineHeight: showUrdu ? 1.8 : 1.4,
                    textAlign: showUrdu ? "right" : "left",
                  }}
                >
                  <span style={{ color: COLORS.teal, fontWeight: 800 }}>☑</span>
                  <span>{q}</span>
                </div>
              ))}
            </div>
          </AnimatedCard>
        </div>
      </div>
    </SceneShell>
  );
};

/**
 * SCENE 6: History, Unit-Matched Trend Charts (Recharts) & Dashboard Analytics
 */
export const Scene6HistoryChartsDashboard = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lineProgress = spring({
    frame: Math.max(0, frame - 20),
    fps,
    config: { damping: 24, stiffness: 60 },
  });

  // Animated SVG line chart coordinates for HbA1c trend (6.8 -> 6.3 -> 5.9)
  const pts = [
    { x: 110, y: 80, label: "Jul '26", val: "6.8%" },
    { x: 350, y: 128, label: "Sep '26", val: "6.3%" },
    { x: 590, y: 168, label: "Nov '26", val: "5.9%" },
  ];

  const kpis = [
    { label: "Saved Reports", value: "3", sub: "Per-person isolated" },
    { label: "Flagged in Latest", value: "1 / 4", sub: "HbA1c mildly high" },
    { label: "Real Edit Accuracy", value: "98.3%", sub: "1 edit / 60 fields" },
    { label: "Daily Quota", value: "5 / day", sub: "Server-side guard" },
  ];

  return (
    <SceneShell chapter="History, Unit-Matched Charts & Dashboard" stepIndex={6}>
      <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
        <div>
          <h2 style={{ fontSize: 40, fontWeight: 800, margin: "0 0 6px" }}>
            Per-Person History, Shaded Trend Charts &amp; Analytics
          </h2>
          <p style={{ fontSize: 19, color: COLORS.muted, margin: 0 }}>
            Separate family profiles (Me, Mother, Father) · Search &amp; pagination · Strict unit-matching on every chart
          </p>
        </div>

        {/* 4 Dashboard KPI Cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 18 }}>
          {kpis.map((k, idx) => (
            <AnimatedCard key={k.label} delay={10 + idx * 10} style={{ padding: "20px 24px" }}>
              <div style={{ fontSize: 15, color: COLORS.muted, fontWeight: 600 }}>{k.label}</div>
              <div style={{ fontSize: 36, fontWeight: 800, color: COLORS.teal, margin: "6px 0" }}>
                {k.value}
              </div>
              <div style={{ fontSize: 14, color: COLORS.muted }}>{k.sub}</div>
            </AnimatedCard>
          ))}
        </div>

        {/* Bottom split: Trend Chart + Feature List */}
        <div style={{ display: "grid", gridTemplateColumns: "1.25fr 0.75fr", gap: 24 }}>
          <AnimatedCard delay={35} style={{ padding: "24px 28px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div>
                <div style={{ fontSize: 22, fontWeight: 800 }}>HbA1c Trend (%) — Profile: Me</div>
                <div style={{ fontSize: 14, color: COLORS.muted }}>
                  Only matching units (%) plotted · Shaded green band = Printed normal range (4.0 – 5.6%)
                </div>
              </div>
              <FlagPill flag="normal" />
            </div>

            <svg width="100%" height="265" viewBox="0 0 700 265">
              {/* Shaded Normal Reference Band (4.0 - 5.6%) */}
              <rect x="60" y="185" width="600" height="52" fill="#10b981" fillOpacity="0.16" rx="4" />
              <text x="650" y="216" textAnchor="end" fontSize="13" fontWeight="700" fill="#065f46">
                Printed Normal Band (4.0 – 5.6%)
              </text>

              {/* Gridlines */}
              {[60, 122, 185, 237].map((y) => (
                <line key={y} x1="60" y1={y} x2="660" y2={y} stroke="#e2e8f0" strokeDasharray="4 4" />
              ))}

              {/* Animated trend path */}
              <path
                d={`M ${pts[0].x} ${pts[0].y} L ${pts[1].x} ${pts[1].y} L ${pts[2].x} ${pts[2].y}`}
                fill="none"
                stroke={COLORS.teal}
                strokeWidth="4.5"
                strokeDasharray="600"
                strokeDashoffset={interpolate(lineProgress, [0, 1], [600, 0])}
              />

              {/* Data Points */}
              {pts.map((p, i) => {
                const ptOpacity = interpolate(lineProgress, [i * 0.28, i * 0.28 + 0.25], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                });
                return (
                  <g key={p.label} opacity={ptOpacity}>
                    <circle cx={p.x} cy={p.y} r="9" fill={COLORS.teal} stroke="#fff" strokeWidth="3" />
                    <text x={p.x} y={p.y - 16} textAnchor="middle" fontSize="16" fontWeight="800" fill={COLORS.ink}>
                      {p.val}
                    </text>
                    <text x={p.x} y="256" textAnchor="middle" fontSize="14" fontWeight="600" fill={COLORS.muted}>
                      {p.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </AnimatedCard>

          <AnimatedCard delay={48} style={{ padding: "24px 26px", display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ fontSize: 21, fontWeight: 800 }}>Complete Product Controls</div>
            {[
              "Search history by lab name, date range & person profile",
              "Print / Save as PDF clean doctor-visit sheet",
              "Feedback widget: Helpful? + Extraction accurate?",
              "Dark & Light theme toggle with high contrast",
              "Settings: Change password, family profiles & Delete Account",
            ].map((item) => (
              <div key={item} style={{ display: "flex", gap: 10, fontSize: 17, color: COLORS.ink, lineHeight: 1.4 }}>
                <span style={{ color: COLORS.teal, fontWeight: 800 }}>✓</span>
                <span>{item}</span>
              </div>
            ))}
          </AnimatedCard>
        </div>
      </div>
    </SceneShell>
  );
};

/**
 * SCENE 7: Real Measured Evaluation Results, Tests & Closing CTA
 */
export const Scene7EvaluationClosing = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const barProg = spring({
    frame: Math.max(0, frame - 18),
    fps,
    config: { damping: 20, stiffness: 80 },
  });

  const bars = [
    { label: "Prompt v1 Field Accuracy (25 Synthetic Reports / 84 Rows)", pct: 100.0, text: "100.0% (84/84)" },
    { label: "Prompt v2 Completed Responses (24/24 Calls · 1 Upstream 503)", pct: 96.4, text: "96.4% Overall · 100% Completed" },
    { label: "Safety Test Set Recall (12/12 Unsafe Blocked, 0 False Positives)", pct: 100.0, text: "20 / 20 Passed" },
    { label: "Vitest Unit + API Cross-User Isolation Suite (npm test)", pct: 100.0, text: "55 / 55 Passed" },
  ];

  return (
    <SceneShell chapter="Measured AI Evaluation & Live Deployment" stepIndex={7}>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div>
          <h2 style={{ fontSize: 42, fontWeight: 800, margin: "0 0 6px" }}>
            Measured Accuracy — Zero Fabricated Numbers
          </h2>
          <p style={{ fontSize: 20, color: COLORS.muted, margin: 0 }}>
            Evaluated on 25 purely synthetic lab reports (CBC, Lipid, LFT, RFT, HbA1c, Thyroid, Urdu headers, blurry/tilted photos) with{" "}
            <strong style={{ color: COLORS.tealDark }}>0 / 25 PII leaks</strong>.
          </p>
        </div>

        {/* Animated Benchmark Bars */}
        <AnimatedCard delay={10} style={{ padding: "28px 34px", display: "flex", flexDirection: "column", gap: 20 }}>
          {bars.map((b) => (
            <div key={b.label}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 18, fontWeight: 700, marginBottom: 8 }}>
                <span>{b.label}</span>
                <span style={{ color: COLORS.teal }}>{b.text}</span>
              </div>
              <div style={{ width: "100%", height: 18, borderRadius: 999, backgroundColor: "#e2e8f0", overflow: "hidden" }}>
                <div
                  style={{
                    width: `${b.pct * barProg}%`,
                    height: "100%",
                    borderRadius: 999,
                    backgroundColor: b.pct === 100 ? COLORS.teal : "#0d9488",
                  }}
                />
              </div>
            </div>
          ))}
        </AnimatedCard>

        {/* Closing Live URL Card */}
        <AnimatedCard
          delay={45}
          style={{
            backgroundColor: COLORS.teal,
            color: "#ffffff",
            border: "none",
            padding: "28px 36px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, opacity: 0.9, letterSpacing: "0.06em", textTransform: "uppercase" }}>
              Try LabLens AI Live on Vercel
            </div>
            <div style={{ fontSize: 38, fontWeight: 800, marginTop: 4 }}>
              https://lablensaii.vercel.app
            </div>
            <div style={{ fontSize: 17, opacity: 0.92, marginTop: 6 }}>
              Evaluator Account: demo@lablens.pk · GitHub: github.com/abdullahayyub/LabLens_Ai
            </div>
          </div>
          <div
            style={{
              textAlign: "right",
              fontSize: 16,
              backgroundColor: "rgba(255,255,255,0.14)",
              padding: "14px 20px",
              borderRadius: 12,
              lineHeight: 1.5,
            }}
          >
            <div><strong>Educational Tool Only</strong></div>
            <div>Does not diagnose or replace your doctor.</div>
          </div>
        </AnimatedCard>
      </div>
    </SceneShell>
  );
};
