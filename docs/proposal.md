# Project Proposal — LabLens AI

> **Note for submission:** Replace the bracketed placeholders (`[Your Student ID]`, `[Interview Quotes]`) with your genuine personal details and notes from your 5 real user interviews before submitting.

## 1. Project Title & One-Line Pitch
**LabLens AI** — For adults in Pakistan and family caregivers helping elderly parents who receive printed or photographed lab reports they cannot understand before their doctor appointment, LabLens AI is a full-stack web application that extracts lab values, flags out-of-range numbers deterministically against the report's printed ranges, explains them in plain English or Urdu, and tracks trends over time. Unlike pasting reports into a generic chatbot, it enforces privacy by design (ignoring patient PII and never storing images), uses deterministic code for flags and critical alerts, keeps per-person history charts, and verifies every explanation with an automated safety checker.

## 2. Student Name & ID
- **Name:** Abdullah Ayyub
- **Student ID:** `[Insert Student ID]`
- **Course:** Introduction to Artificial Intelligence

## 3. Problem Statement
Adults and family caregivers in Pakistan regularly receive printed or WhatsApp-photographed lab reports (CBC, Lipid Profile, HbA1c, LFT, RFT, Thyroid, Vitamin D) days before seeing a doctor. Medical abbreviations (`Hb`, `TLC`, `SGPT`, `TSH`, `LDL`), inconsistent units across labs, and English-only tables cause anxiety and leave patients unprepared for short clinic appointments.

**User Interview Evidence (5+ Real Users):**
- `[Insert genuine summary & quotes from your 5 user interviews here]`

## 4. Target User Persona
- **Primary Persona:** Adults in Pakistan (ages 25–65) and adult children helping elderly parents manage routine or chronic check-ups.
- **Device & Language:** Primarily Android smartphones (360 px+) and laptops; comfortable in English or Urdu (`اردو`).
- **Goals:** Understand which numbers are outside the printed range, learn what each test measures without panic, prepare 5–8 focused questions for the doctor, and see whether numbers changed since the last test.

## 5. Existing Solutions & Gap
1. **Asking ChatGPT directly:** Users must manually type numbers or upload raw photos containing CNIC/name/phone; no persistent history charts per family member; no deterministic flag computation; risk of hallucinated ranges or diagnostic phrasing.
2. **Reading lab PDFs / Google Search:** Searching individual abbreviations yields alarming worst-case results and ignores the lab's printed reference range.
3. **Lab portals (Chughtai / Aga Khan / IDC):** Only show reports from a single lab chain, rarely provide Urdu plain-language summaries, and do not unify trends across different labs.

**LabLens AI's Gap:** Cross-lab canonical alias normalization, deterministic printed-range flagging, human confirmation step, English/Urdu educational explanations with automated safety checks, and per-person unit-matched trend charts.

## 6. Main User Flow
1. User signs up or signs in (protected session via Auth.js).
2. User uploads a phone photo or PDF (compressed in-browser to ≤1280 px).
3. Vision AI extracts test names, numeric values, units, and printed reference ranges (ignoring patient identity fields).
4. User reviews and edits rows in the Confirmation Table, then clicks Confirm.
5. Deterministic code computes Low / Normal / High / No-Range flags, critical banner (if >50% outside bound), and history trends (only when units match).
6. Explanation LLM generates plain-language summaries + 5–8 doctor questions in English or Urdu, verified by a banned-pattern safety scanner.
7. Results are stored privately per user & person profile; user explores History, Recharts trend charts, Dashboard metrics, and printable doctor sheets.

## 7. AI Component (Level 3+ Engineered Pipeline)
- **Step 1 (Vision Extraction):** Gemini vision model (`gemini-3.5-flash-lite`) isolated in `lib/ai.ts`, Zod-verified with retry on malformed JSON, mapped to canonical keys (`lib/testAliases.ts`).
- **Step 2 (Deterministic Rules):** Flags (`lib/flags.ts`) and trends (`lib/trends.ts`) are computed in pure TypeScript — never delegated to the LLM.
- **Step 3 (Safety-Checked Explanation & Translation):** Structured JSON output (`lib/explainService.ts`) verified by `lib/safety.ts` against diagnostic and medication/dosage patterns.
- **Measured Accuracy:** Evaluated on 25 synthetic lab reports comparing Prompt v1 vs Prompt v2 (`docs/results.md`), plus real-world accuracy tracked from user confirmation edits on the Dashboard.

## 8. Features (MoSCoW)
- **MUST:** Landing page + disclaimer, Auth (register/login/logout/protected routes), Upload with browser compression & camera capture, Editable Confirmation Table, Deterministic Flags & Critical Banner, English & Urdu explanations + 5–8 doctor questions, History search & pagination, Unit-matched Recharts Trend Charts, Dashboard analytics, Feedback widget, Profile/Settings + Delete Report + Delete Account, Privacy page, Daily upload limits & login rate limiting.
- **SHOULD:** Multi-person family profiles (`Me`, `Mother`, `Father`), Printable doctor-visit sheet (print CSS), Dark & Light themes, "How it works" page.
- **COULD:** Side-by-side report comparison, Installable PWA.
- **WON'T:** Medical diagnosis, treatment/medication recommendations, native mobile app, doctor sharing portal, payments.

## 9. Tech Stack
Next.js (App Router, React, TypeScript), Tailwind CSS, shadcn-style UI, Lucide Icons, Recharts, MongoDB Atlas + Mongoose (database `lablens`), Auth.js v5 (Credentials + `bcryptjs`), Zod, Vitest, Google Gemini Vision API (isolated in `lib/ai.ts`), hosted on Vercel Hobby plan.

## 10. Top 3 Risks & Fallbacks
1. **Blurry phone photo / bad OCR:** Mitigated by client-side compression preview, 1 automatic JSON retry, and the mandatory Human Confirmation Table where users can edit or type any row.
2. **Unsafe diagnostic LLM phrasing:** Mitigated by deterministic flagging in code, strict system prompt rules, automated post-LLM regex safety checker (`lib/safety.ts`) with 1 retry, and guaranteed-safe fallback texts.
3. **Free-tier API quota or timeout:** Mitigated by 5-reports/day server-side quota (`lib/usage.ts`), cached Urdu translations in MongoDB, `maxDuration = 60` + 45s timeout handling, and single-file provider adapter (`lib/ai.ts`) for instant provider swap.

## 11. Idea Quality Test (Section 4)
| # | Criterion | Score (0–2) | Justification |
| :--- | :--- | :---: | :--- |
| 1 | Real user | 2 | Adults & caregivers in Pakistan managing routine lab tests |
| 2 | Real, frequent pain | 2 | Confusion & anxiety before every lab follow-up appointment |
| 3 | AI is essential | 2 | Fails without Vision OCR extraction & bilingual plain-language synthesis |
| 4 | More than one AI call | 2 | Multi-step pipeline: Vision Extract → Human Confirm → Deterministic Flags → Safe Explain + Cached Urdu |
| 5 | Data and memory | 2 | Per-person history, unit-matched trends, dashboard analytics & edit-accuracy tracking |
| 6 | Actionable output | 2 | Doctor-questions checklist, printable appointment sheet, critical-alert prompt |
| 7 | Feasible | 2 | Free-tier Vercel + MongoDB Atlas + Gemini Flash Lite |
| 8 | Differentiated | 2 | Privacy-by-design, deterministic ranges/flags, Urdu support, cross-lab trend tracking |
| | **Total** | **16 / 16** | |
