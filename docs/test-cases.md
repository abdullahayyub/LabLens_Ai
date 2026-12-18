# Functional & Security Test Cases — LabLens AI

All core logic, safety, and API security test cases are automated via Vitest (`npm test`) and verified against the live deployment at https://lablensaii.vercel.app/.

| ID | Test Case | Steps | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-01** | Register new account | Open `/register`, enter name, email, 8+ char password, language, submit | Account created (bcrypt cost 10), default `"Me"` profile created, redirected to `/dashboard` | As expected | **Pass** |
| **TC-02** | Register duplicate email | Submit `/register` with an already registered email | HTTP 409 with clear message `"An account with this email already exists."` | As expected | **Pass** |
| **TC-03** | Login & session persistence | Sign in on `/login`, reload `/dashboard` | Session persists across refresh; `/login` redirects to `/dashboard` when signed in | As expected | **Pass** |
| **TC-04** | Login rate limiting | Submit 5 wrong passwords for the same email within 15 minutes, then attempt 6th login | Locked out with clear message: `"Too many failed login attempts. Please wait 15 minutes..."` | As expected | **Pass** |
| **TC-05** | Valid lab report upload | On `/upload`, upload a synthetic JPG/PNG/PDF lab report → review table → click Confirm | Browser compresses image ≤1280 px, Vision AI extracts JSON, flags computed in code, plain explanation + 5–8 questions saved and shown on `/reports/:id` | As expected | **Pass** |
| **TC-06** | Non-image / invalid file | Upload a `.txt` or `.docx` file on `/upload` or `POST /api/reports/extract` | HTTP 400 clear error (`"Only JPG, PNG, and PDF files are supported."`), **zero AI calls made** | Verified in `tests/api.test.ts` | **Pass** |
| **TC-07** | Oversized file (> 4 MB) | Attempt to upload a file > 4 MB | Rejected with HTTP 400 clear error, **zero AI calls made** | Verified in `tests/api.test.ts` | **Pass** |
| **TC-08** | PDF > 3 pages | Upload a 4+ page PDF to `/api/reports/extract` | Rejected with HTTP 400 (`"PDF reports are limited to 3 pages..."`), zero AI calls | Enforced via `pdf-lib` before AI | **Pass** |
| **TC-09** | Blurry / unreadable image | Upload blurry synthetic image (`eval/cases/case-14.jpg`) or blank image | Either extracts cleanly or prompts user to retake photo / edit manually in Confirmation Table (no crash) | Verified in eval & UI | **Pass** |
| **TC-10** | Report with missing reference ranges | Confirm a test row with blank `refLow` and `refHigh` (`case-09`) | Flagged as `"No range on report"` (`no_range`), NOT flagged Low/High, no range invented | Verified in `tests/flags.test.ts` | **Pass** |
| **TC-11** | Critical outlier (>50% beyond bound) | Confirm a test value > 1.5× `refHigh` or < 0.5× `refLow` (`case-10`) | Fixed code-generated red banner displayed: `"One or more values are significantly outside the reference range. Please contact your doctor promptly."` | Verified in `tests/flags.test.ts` | **Pass** |
| **TC-12** | Daily upload limit reached | User with `reportCount === 5` for today calls `POST /api/reports/extract` | HTTP 429 clear message before any AI call is made | Verified in `tests/api.test.ts` | **Pass** |
| **TC-13** | Bad AI JSON / malformed output | Vision model returns invalid JSON on first attempt | Retries once with `EXTRACTION_STRICT_RETRY_SUFFIX`; returns friendly 502 error if still invalid | Implemented & Zod-guarded | **Pass** |
| **TC-14** | AI timeout | Model call exceeds 45s timeout inside `lib/ai.ts` | Returns friendly HTTP 504 message (never raw stack trace or blank screen) | Implemented via `withTimeout` | **Pass** |
| **TC-15** | Unsafe LLM output (diagnosis/dosage) | Test 20-case safety set (`tests/safety.test.ts`) including English & Urdu diagnoses and drug doses | 12/12 unsafe outputs blocked; 8/8 educational explanations pass; triggers 1 stricter retry → safe fallback | 21/21 Vitest tests passing | **Pass** |
| **TC-16** | English / Urdu toggle | Open saved report, click **اردو** toggle | Translates & caches Urdu summary, explanations, and questions in MongoDB with RTL Urdu font | As expected | **Pass** |
| **TC-17** | Trend chart unit mismatch | Track same test with `mg/dL` and `mmol/L` readings | Mismatched units are never plotted on the same axis; UI displays unit notice & unit selector | Verified in `tests/trends.test.ts` & `/api/tests/:testKey/history` | **Pass** |
| **TC-18** | Cross-user access control | Logged in as User B, call `GET /api/reports/:userAReportId` and `DELETE /api/reports/:userAReportId` | Both return HTTP `404 Not Found`; User A's data untouched | Verified in `tests/api.test.ts` | **Pass** |
| **TC-19** | Delete single report | Click **Delete → Confirm** on `/reports/:id` or `/history` | Deletes report, results, and feedback cleanly from MongoDB | As expected | **Pass** |
| **TC-20** | Delete entire account | On `/settings`, type `DELETE` and click **Permanently Delete Account** | Cascade-deletes user, persons, reports, results, feedback, usage, loginAttempts, and signs out | As expected | **Pass** |
