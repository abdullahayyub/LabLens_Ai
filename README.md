# LabLens AI

> **Live Deployment (Vercel):** https://lablensaii.vercel.app/
>
> **Educational Disclaimer:** *This tool explains lab values in general terms. It does not diagnose, treat, or replace your doctor.*

**LabLens AI** is a full-stack Next.js (App Router) + MongoDB web application that helps adults in Pakistan and family caregivers helping elderly parents understand printed or photographed lab reports (CBC, Lipid Profile, LFT, RFT, HbA1c, Thyroid, Vitamin D, etc.) before their doctor appointment.

---

## Problem & Target User

- **Target User:** Adults in Pakistan and family members helping elderly parents who receive printed or WhatsApp-photographed lab reports days before seeing a doctor.
- **Problem:** Lab tables use dense abbreviations (`Hb`, `TLC`, `SGPT`, `TSH`, `LDL`), vary in layout and units across labs, and are printed only in English. Searching numbers online creates panic, while pasting raw photos into general chatbots exposes patient identity data (name, CNIC, phone), offers no persistent per-person history, and risks hallucinated ranges or unsafe diagnoses.
- **Why LabLens AI Passes the ChatGPT & Remove-the-AI Tests:** Removing Vision AI extraction and bilingual explanation removes the app's core workflow, while deterministic range flagging, human confirmation accuracy tracking, privacy-by-design PII suppression, Urdu support, and per-person unit-matched history charts deliver structured clinical literacy no single chat message provides.

---

## Implemented Features

### Core (MUST — all live on Vercel)
- **Landing Page & Disclaimers:** Explains the app in 10 seconds with the educational disclaimer on the landing, upload, auth, dashboard, charts, privacy, and every report page.
- **Authentication & Authorization:** Register, login, logout via Auth.js v5 (`Credentials` + `bcryptjs` cost 10), sessions survive page refresh, Next.js 16 `proxy.ts` route protection, login rate limiting (5 failed attempts / 15 min per email), and strict `userId` isolation on every API query.
- **Mobile-First Upload & Browser Compression:** Drag-and-drop, file picker, and mobile rear-camera capture (`JPG/PNG/PDF ≤ 4 MB`, `PDF ≤ 3 pages` via `pdf-lib`). Photos are resized to ≤1280 px and JPEG-compressed in the browser via HTML5 `<canvas>` before upload.
- **Editable Human Confirmation Table:** Review extracted rows, edit any field, add missed rows, or delete extra rows before saving. Tracks `fieldsCorrectedCount / totalFields` to measure real-world extraction accuracy.
- **Deterministic Flags & Critical Banner:** `Low / Normal / High / No range on report` flags computed strictly in TypeScript (`lib/flags.ts`) from the lab's printed ranges only. Values >50% beyond a printed bound or carrying a lab critical marker trigger a fixed code-generated alert banner.
- **Plain-Language Explanations & Doctor Questions (English + اردو):** Calm, non-diagnostic educational summaries, per-test explanations, and 5–8 interactive appointment questions with an English / Urdu toggle (on-demand Urdu cached in MongoDB with RTL Urdu font).
- **History & Unit-Matched Trend Charts:** Paginated report history searchable by lab name, date range, and person profile; Recharts line charts with shaded printed reference bands that strictly separate incompatible units.
- **Dashboard, Feedback & Settings:** Total reports, latest report summary & flagged count, most frequently flagged tests, real-world confirmation accuracy %, helpfulness & extraction feedback summary, daily upload quota (5/day enforced server-side before AI calls), profile/language/password management, single-report delete, full cascade account deletion, and Privacy Policy page.

### Additional (SHOULD — also live)
- **Family Person Profiles:** Separate profiles (`Me`, `Mother`, `Father`, etc.) so trends never mix across family members.
- **Printable Doctor Sheet:** Clean `@media print` CSS for saving any report + questions checklist via browser *Print → Save as PDF*.
- **Light & Dark Themes:** Accessible light/dark toggle persisted in `localStorage`.
- **"How It Works" Page:** Step-by-step transparency page (`/how-it-works`) explaining the 7-stage pipeline.

---

## Architecture Diagram

```text
User's Browser (Mobile 360px+ / Laptop)
  │  HTML5 Canvas Resize (≤1280px JPEG) · Confirmation Table · Recharts · Print CSS
  ▼  HTTPS (/api/* relative routes — zero secrets in browser)
┌──────────────────────────────────────────────────────────────────────┐
│                  VERCEL — Next.js 16 App Router (Node.js)            │
│                                                                      │
│  proxy.ts ──► Auth.js v5 JWT guard on protected pages                │
│  API Route Handlers (/app/api/*)                                     │
│   ├── Auth & Rate Limit (lib/auth.ts — bcrypt cost 10, 5 fails/15m)  │
│   ├── Input & AI Output Validation (lib/validators.ts — Zod)         │
│   ├── Daily Quota (lib/usage.ts — 5 reports/day BEFORE AI calls)     │
│   ├── Deterministic Engine (never delegated to LLM):                 │
│   │     • lib/testAliases.ts (canonical keys & unit matching)        │
│   │     • lib/flags.ts (Low/Normal/High/No-Range + >50% critical)    │
│   │     • lib/trends.ts (rising/falling/stable with unit matching)   │
│   │     • lib/safety.ts (post-LLM banned diagnosis/dosage scanner)   │
│   └── Single AI Adapter (lib/ai.ts + versioned lib/prompts.ts)       │
└──────────────┬───────────────────────────────────────┬───────────────┘
               │                                       │
               ▼                                       ▼
   MongoDB Atlas (db: lablens)             Google Gemini Vision / LLM
   Cached Mongoose (lib/db.ts)             Call 1: File (RAM) -> JSON
   7 indexed collections                   Call 2: Sanitized -> Explain
   (Zero raw files / Zero PII)             Call 3: Cached Urdu translate
```

---

## AI Pipeline & Measured Evaluation Results

All provider-specific SDK code lives strictly in `lib/ai.ts` using `AI_API_KEY` and `AI_MODEL` (`gemini-3.5-flash-lite`), allowing instant provider switching by editing one file.

### 1. Synthetic Extraction Benchmark (25 Reports / 84 Rows — Prompt v1 vs v2)
Generated 25 purely synthetic lab report images + ground-truth JSONs (`eval/cases/`) covering CBC, Lipid, LFT, RFT, HbA1c, Thyroid, Vitamins, Urdu headers, blurry/tilted phone photos, one-sided bounds (`< 130`, `> 40`, `Up to 41`), missing ranges, qualitative rows, printed critical markers, and dummy PII headers. Run via `npm run eval:run` (full report in [`docs/results.md`](docs/results.md)):

| Metric | Prompt v1 (Baseline) | Prompt v2 (Production) | Notes |
| :--- | :---: | :---: | :--- |
| **Test Name (Canonical Key)** | 100.0% (84/84) | 96.4% (81/84) | 100% (81/81) on all 24 completed v2 responses |
| **Numeric Value (Exact)** | 100.0% (84/84) | 96.4% (81/84) | Comma numbers (`245,000`) & decimals matched |
| **Unit (Normalized)** | 100.0% (84/84) | 96.4% (81/84) | Equivalent spellings (`gm/dL` = `g/dL`) normalized |
| **Printed Reference Range** | 100.0% (84/84) | 96.4% (81/84) | Missing ranges stayed `null` (0 invented ranges) |
| **Dummy PII Header Leaks** | **0 / 25** | **0 / 25** | Name, CNIC & phone ignored on 100% of reports |
| **Upstream API Errors** | 0 / 25 | 1 / 25 (`503` high demand on `case-24`) | Handled gracefully in production via retry + manual confirmation |

### 2. Automated Safety & Unit Test Suite (`npm test`)
- **6 Vitest suites, 54 / 54 tests passing:**
  - `tests/flags.test.ts` (12 tests): boundary values, missing ranges, one-sided bounds, >50% critical alerts, printed critical markers.
  - `tests/safety.test.ts` (21 tests — **20-case safety set** + payload scan): **12/12** unsafe English & Urdu outputs (diagnoses, drug doses, stop/start directives) blocked (**100% recall**); **8/8** safe educational outputs passed (**0% false positives**).
  - `tests/testAliases.test.ts` (4 tests): Pakistani lab aliases & unit mismatch detection.
  - `tests/trends.test.ts` (6 tests): rising/falling/stable math & unit mismatch protection.
  - `tests/validators.test.ts` (4 tests): Zod coercion & non-numeric row dropping.
  - `tests/api.test.ts` (7 tests): 401 unauthorized guards, 400 invalid inputs/files/>4 MB, 429 daily limit before AI, and **404 cross-user isolation** (User B cannot read or delete User A's reports).

---

## Safety & Privacy Design

Full details are documented in [`docs/privacy.md`](docs/privacy.md) and shown live at `/privacy`:
- **No original images or PDFs stored** (processed in RAM and immediately discarded).
- **No patient PII extracted or sent to AI** (name, CNIC, phone, address, age excluded).
- **No invented reference ranges** (`no_range` badge when omitted on the report).
- **Deterministic flags & critical alerts** computed strictly in TypeScript (`lib/flags.ts`).
- **Automated post-LLM safety checker** (`lib/safety.ts`) with 1 retry and guaranteed-safe fallback texts.
- **Full user control:** delete any single report or permanently delete your account and all data from `/settings`.

---

## Screenshots

*(Add screenshots captured from https://lablensaii.vercel.app/ before final submission: Landing Page, Upload & Preview, Confirmation Table, Report Explanation in English & Urdu, History Search, Recharts Trend Chart, and Dashboard.)*

---

## Running Locally

### Prerequisites
- Node.js 20+ (tested on Node 26)
- A MongoDB Atlas cluster (database name `lablens`)
- A Google AI Studio Gemini API key

### Setup Steps
```bash
git clone https://github.com/abdullahayyub/LabLens_Ai.git
cd LabLens_Ai
npm install
```

Create `.env.local` from `.env.example` (never commit `.env.local`):
```env
MONGODB_URI=mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/lablens?retryWrites=true&w=majority
AUTH_SECRET=<random-32-byte-base64-string>
AI_API_KEY=<your-google-ai-studio-key>
AI_MODEL=gemini-3.5-flash-lite
```

Seed the synthetic demo account and start the dev server:
```bash
npm run seed      # Creates demo@lablens.pk with 3 synthetic sample reports
npm run dev       # Opens http://localhost:3000
```

Run tests and evaluation:
```bash
npm test              # Runs all 54 Vitest unit & API security tests
npm run lint          # Runs ESLint
npm run build         # Verifies TypeScript & Next.js production build
npm run eval:generate # Regenerates the 25 synthetic lab report images + JSONs
npm run eval:run      # Runs real Vision AI evaluation (Prompt v1 vs v2)
```

---

## Test Account Credentials (for Evaluator)

Seeded with **3 purely synthetic sample reports** across 3 dates (HbA1c, Vitamin D, Hemoglobin, LDL Cholesterol) so Dashboard, History, and Trend Charts can be inspected immediately:
- **Email:** `demo@lablens.pk`
- **Password:** `LabLensDemo123!`

---

## Documentation Index
- [`docs/proposal.md`](docs/proposal.md) — Project proposal template (Appendix A)
- [`docs/design.md`](docs/design.md) — System architecture, user stories, schema & API table
- [`docs/privacy.md`](docs/privacy.md) — Privacy-by-design & safety rules
- [`docs/test-cases.md`](docs/test-cases.md) — Functional & security test cases table (TC-01 – TC-20)
- [`docs/results.md`](docs/results.md) — Real measured AI evaluation results (v1 vs v2 + 20-case safety set)

---

## Credits & AI Tool Usage Declaration

- **Open-Source Libraries & Services:** Next.js, React, Tailwind CSS, Lucide Icons, Recharts, Mongoose, MongoDB Atlas, Auth.js (NextAuth v5), `bcryptjs`, Zod, `pdf-lib`, `sharp`, Vitest, Google Gen AI SDK (`@google/genai`), and Vercel.
- **AI Coding Assistant Declaration:** **Antigravity** (Google DeepMind's agentic AI coding assistant) was used as a development and productivity aid to scaffold modules, write unit/API tests, generate the synthetic evaluation pipeline, and refine documentation. All code is structured cleanly into small, commented modules and reviewed so the author can explain and modify every line during the viva.
