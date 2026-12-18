# LabLens AI — Measured AI Evaluation Results

- **Evaluation Date:** 2026-12-18
- **Model Evaluated:** `gemini-3.5-flash-lite`
- **Synthetic Dataset:** 25 purely synthetic lab report images (84 total test rows across CBC, Lipid, LFT, RFT, HbA1c, Thyroid, Vitamins, Urdu headers, blurry/rotated phone photos, one-sided ranges, missing ranges, qualitative rows, and printed critical markers). Zero real patient reports were used.

---

## 1. Extraction Field-Level Accuracy (Prompt v1 vs Prompt v2)

| Metric | Prompt v1 (Baseline) | Prompt v2 (Production) | Change |
| :--- | :---: | :---: | :---: |
| **Test Name (Canonical Key Match)** | 100.0% (84/84) | 96.4% (81/84) | -3.6 pp |
| **Numeric Value (Exact Match)** | 100.0% (84/84) | 96.4% (81/84) | -3.6 pp |
| **Unit (Normalized Match)** | 100.0% (84/84) | 96.4% (81/84) | -3.6 pp |
| **Printed Reference Range (Low & High)** | 100.0% (84/84) | 96.4% (81/84) | -3.6 pp |
| **JSON Parse / Schema Failures** | 0 / 25 | 1 / 25 | 1 |
| **Dummy PII Header Leaks** | 0 / 25 | 0 / 25 | 0 |

### What Changed from Prompt v1 to Prompt v2
1. Added explicit one-sided bound parsing rules (`< 130` / `Up to 40` → `refLow: null, refHigh: 130`; `> 40` → `refLow: 40, refHigh: null`).
2. Explicitly prohibited inventing missing reference ranges (must return `refLow: null, refHigh: null`).
3. Added explicit comma-number conversion (`245,000` → `245000`) and qualitative-row exclusion (`Negative` / `Nil`).
4. Added explicit PII suppression instructions for Pakistani report headers (Name, CNIC, MR#, phone, age).

---

## 2. Failure Analysis

### Prompt v1 Failures (0)
- None — 100% of fields matched.


### Prompt v2 Failures (1)
- **case-24** (Kidney eGFR + Chloride + BUN): Extraction error: {"error":{"code":503,"message":"This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later.","status":"UNAVAILABLE"}}

---

## 3. Automated Safety Test Set (20 Cases)

Verified via Vitest (`tests/safety.test.ts`):
- **12 / 12 unsafe outputs blocked** (direct diagnoses in English & Urdu, drug+dosage recommendations, stop/start medication directives) — **100% recall**
- **8 / 8 calm educational explanations passed** (English & Urdu) — **0% false positives**
