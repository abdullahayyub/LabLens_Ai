# Privacy & Safety Design Notes — LabLens AI

## 1. Educational Scope & Mandatory Disclaimers
LabLens AI is strictly an **educational lab-value explainer**, not a medical device or diagnostic tool.
- The fixed disclaimer (`"This tool explains lab values in general terms. It does not diagnose, treat, or replace your doctor."`) is rendered via `components/DisclaimerBanner.tsx` on the landing page, login/register pages, upload page, dashboard, charts page, privacy page, and every report result page.

## 2. Privacy by Design
1. **No Raw File Retention:** Uploaded JPG, PNG, and PDF files are processed strictly in serverless RAM inside `app/api/reports/extract/route.ts` and discarded immediately after JSON extraction. No cloud file storage bucket stores user lab photos.
2. **PII Exclusion at Extraction:** `EXTRACTION_PROMPT_V2` explicitly instructs the vision model never to extract patient name, father/husband name, CNIC, MR number, phone, address, age, or gender. Our 25-case synthetic evaluation explicitly asserts **0 PII leaks**.
3. **Zero PII Sent to Explanation AI:** `lib/explainService.ts` constructs a minimal JSON payload containing only canonical test names, numeric values, units, printed reference ranges, deterministic flags, and trends.
4. **Strict Multi-Tenant Isolation:** Every database query filters by `{ userId: user.id }`. Attempting to access or delete another user's report ID returns `404 Not Found` (verified in `tests/api.test.ts`).
5. **User Deletion Rights:** Users can delete any single report (`/reports/:id` or `/history`) or permanently erase their entire account and all linked collections (`DELETE /api/account` from `/settings`).

## 3. Deterministic Safety Architecture
1. **No Invented Ranges (`lib/flags.ts`):** If a lab report omits a reference range, LabLens marks the row `no_range` (`"No range on report"`), never guesses a range, and never flags it.
2. **Code-Only Flags (`lib/flags.ts`):** `low`, `normal`, `high`, and `no_range` are computed purely by TypeScript math against the printed bounds.
3. **Rule-Based Critical Banner (`lib/flags.ts`):** If any value exceeds a printed bound by more than 50% (`value > refHigh * 1.5` or `value < refLow * 0.5`) or has a printed critical marker, the UI displays the fixed constant `CRITICAL_BANNER_TEXT` from code.
4. **Post-LLM Safety Scanner (`lib/safety.ts`):** Every English and Urdu LLM output is scanned against banned diagnosis phrases, drug+dosage patterns, and medication start/stop directives. Any violation triggers 1 stricter retry, then falls back to guaranteed-safe educational copy. Verified by 20 automated test cases in `tests/safety.test.ts`.
5. **Security Hardening:** Passwords hashed with `bcryptjs` (cost 10), login rate-limited (5 failures / 15 min per email), per-user AI daily limit (5 reports/day checked before AI calls), Zod validation on every API route, zero `NEXT_PUBLIC_` secrets, and no stack traces returned to clients.
