# System Design Document — LabLens AI

## 1. User Stories & Acceptance Criteria

1. **Upload & Extract Report**
   - *As a patient or caregiver, I want to upload a photo or PDF of a lab report so that I do not have to type every value manually.*
   - Accepts JPG/PNG/PDF up to 4 MB (PDF ≤ 3 pages); compresses photos in the browser to ≤ 1280 px; enforces 5 reports/day before calling AI; never stores the original file.
2. **Confirm & Correct Values**
   - *As a user, I want to review and fix any OCR mistakes before saving so that my history and explanations are accurate.*
   - Editable rows (add/edit/remove); counts exact field edits (`fieldsCorrectedCount / totalFields`).
3. **Deterministic Flags & Critical Notice**
   - *As a user, I want clear Low / Normal / High flags based strictly on my lab's printed ranges without invented ranges.*
   - Computed in `lib/flags.ts`; missing ranges marked `"No range on report"`; >50% outliers or printed critical markers display fixed code-generated banner.
4. **English & Urdu Explanations**
   - *As a caregiver helping elderly parents, I want plain-language explanations and doctor questions in English or Urdu.*
   - Non-diagnostic educational copy verified by `lib/safety.ts`; cached Urdu translations in MongoDB; printable doctor checklist.
5. **History & Trend Charts**
   - *As a user, I want to search past reports and see how a test changes over time per family member.*
   - Paginated history with lab search & date filters; Recharts line chart with shaded printed reference band strictly when units match.
6. **Account Privacy & Data Control**
   - *As a user, I want strict account isolation and the ability to delete any report or my entire account.*
   - Every query scoped to `userId`; cross-user access returns `404`; one-click report deletion and full cascade account deletion.

---

## 2. Architecture Diagram

```text
Browser (Mobile 360px+ / Desktop)
  │  Client Canvas Compression (≤1280px JPEG)
  │  Confirmation Table · Recharts · Print CSS · Light/Dark Theme
  ▼  HTTPS (Relative /api/* routes)
┌─────────────────────────────────────────────────────────────────────┐
│                 VERCEL — Next.js 16 App Router (Node.js)            │
│                                                                     │
│  proxy.ts (Auth.js JWT guard on protected pages)                    │
│  App Router API Handlers (/app/api/*)                               │
│   ├── Auth & Rate Limiting (lib/auth.ts — bcrypt + 5 fails / 15m)   │
│   ├── Validation (lib/validators.ts — Zod on inputs & AI JSON)      │
│   ├── Daily Quota (lib/usage.ts — 5 reports/day before AI calls)    │
│   ├── Deterministic Core:                                           │
│   │     • lib/testAliases.ts (canonical keys & unit normalization)  │
│   │     • lib/flags.ts (Low/Normal/High/No-Range + >50% critical)   │
│   │     • lib/trends.ts (rising/falling/stable when units match)    │
│   │     • lib/safety.ts (banned-content scanner + safe fallbacks)   │
│   └── Isolated AI Adapter (lib/ai.ts + lib/prompts.ts)              │
└──────────────┬──────────────────────────────────────┬───────────────┘
               │                                      │
               ▼                                      ▼
   MongoDB Atlas (db: lablens)              Gemini Vision & LLM API
   Cached Mongoose (lib/db.ts)              Call 1: File -> Draft JSON
   7 indexed collections                    Call 2: Sanitized -> Explain
   (Zero raw files / Zero PII)              Call 3: On-demand Urdu cache
```

---

## 3. Database Schema (MongoDB Atlas — `lablens`)

| Collection | Key Fields | Indexes |
| :--- | :--- | :--- |
| `users` | `name`, `email` (unique), `passwordHash`, `language`, `createdAt` | `email` (unique) |
| `persons` | `userId`, `label`, `isDefault`, `createdAt` | `{ userId: 1, createdAt: 1 }` |
| `reports` | `userId`, `personId`, `reportDate`, `labName`, `status`, `summary`, `summaryUr`, `questions[]`, `questionsUr[]`, `criticalBanner`, `criticalReasons[]`, `modelName`, `promptVersion`, `fieldsCorrectedCount`, `totalFields`, `createdAt` | `{ userId: 1, reportDate: -1 }`, `{ userId: 1, personId: 1, reportDate: -1 }` |
| `results` | `reportId`, `userId`, `personId`, `testKey`, `displayName`, `value`, `unit`, `refLow`, `refHigh`, `rawRangeText`, `flag`, `isCritical`, `trend`, `previousValue`, `explanation`, `explanationUr`, `reportDate` | `{ userId: 1, personId: 1, testKey: 1, reportDate: 1 }`, `{ reportId: 1 }` |
| `feedback` | `reportId`, `userId`, `helpful`, `extractionCorrect`, `comment`, `createdAt` | `{ reportId: 1, userId: 1 }` (unique) |
| `usage` | `userId`, `date` (`YYYY-MM-DD`), `reportCount` | `{ userId: 1, date: 1 }` (unique) |
| `loginAttempts` | `email` (unique), `count`, `windowStart` | `{ email: 1 }` (unique) |

---

## 4. API Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | Public | Serverless health check |
| `POST` | `/api/auth/register` | Public | Create user (bcrypt cost 10) + default `"Me"` profile |
| `GET/POST` | `/api/auth/[...nextauth]` | Public | Auth.js v5 login/logout/session with 5/15m rate limit |
| `POST` | `/api/reports/extract` | User | File validate + PDF ≤3 pages + quota → Vision AI Call 1 → draft JSON |
| `POST` | `/api/reports` | User | Save confirmed rows + flags + trends + AI Call 2 + safety scan |
| `GET` | `/api/reports` | User | Paginated history with labName search, date range, person filter |
| `GET/DELETE` | `/api/reports/[id]` | User | Fetch or delete single report (strict owner check → 404 otherwise) |
| `POST` | `/api/reports/[id]/translate` | User | On-demand safety-checked Urdu translation, cached in MongoDB |
| `POST` | `/api/reports/[id]/feedback` | User | Save helpfulness & extraction accuracy feedback |
| `GET` | `/api/tests` | User | Distinct canonical tests tracked for a person profile |
| `GET` | `/api/tests/[testKey]/history` | User | Unit-matched time series + printed reference band for Recharts |
| `GET` | `/api/dashboard/stats` | User | Total reports, latest summary, top flagged tests, edit accuracy, feedback |
| `GET/PATCH` | `/api/profile` | User | View/update name, language, or password |
| `GET/POST` | `/api/persons` | User | List or create family member profiles |
| `DELETE` | `/api/persons/[id]` | User | Remove non-default empty family profile |
| `DELETE` | `/api/account` | User | Cascade-delete user and all associated records |
