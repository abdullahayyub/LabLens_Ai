# LabLens AI

> **Live URL:** *(Will be added immediately after Phase 1 Vercel deployment)*

**Plain-language AI lab report explainer for adults and caregivers in Pakistan.**

Upload a photo or PDF of a lab report (CBC, lipid profile, LFT, RFT, HbA1c, thyroid, vitamin D, etc.), review and confirm the extracted table, see deterministic Low/Normal/High flags against the lab's printed reference ranges, read calm educational explanations in **English or Urdu**, prepare questions for your doctor, and track trends over time.

> **Educational Disclaimer:** This tool explains lab values in general terms. It does not diagnose, treat, or replace your doctor.

## Local Setup

1. Clone this repository and install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your credentials (`MONGODB_URI`, `AUTH_SECRET`, `AI_API_KEY`, `AI_MODEL`).
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Run unit tests:
   ```bash
   npm test
   ```

## Tech Stack
- **Framework:** Next.js (App Router, React, TypeScript)
- **Styling & UI:** Tailwind CSS, shadcn/ui primitives, Lucide Icons, Recharts
- **Database & Auth:** MongoDB Atlas + Mongoose (cached serverless connection), Auth.js (Credentials + bcryptjs)
- **Validation & Testing:** Zod, Vitest
- **AI Layer:** Isolated in `lib/ai.ts` (vision extraction + plain-language explanation)

## AI Tool Usage Declaration
Built step by step for the Introduction to AI semester project with assistance from Antigravity (AI coding assistant). All code is modular, commented, and reviewed for full viva comprehension.
