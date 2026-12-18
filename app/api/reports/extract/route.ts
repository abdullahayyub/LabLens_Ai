import { NextResponse } from "next/server";
import { PDFDocument } from "pdf-lib";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getDailyUsage } from "@/lib/usage";
import { extractLabReportJSON, getAiModelName } from "@/lib/ai";
import {
  EXTRACTION_PROMPT_V2,
  EXTRACTION_PROMPT_VERSION,
  EXTRACTION_STRICT_RETRY_SUFFIX,
} from "@/lib/prompts";
import { parseAndVerifyExtraction } from "@/lib/validators";
import { normalizeUnit, resolveTestKey } from "@/lib/testAliases";

// Maximum function execution time allowed on Vercel Hobby plan
export const maxDuration = 60;

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "application/pdf",
]);
const MAX_FILE_BYTES = 4 * 1024 * 1024; // 4 MB
const MAX_PDF_PAGES = 3;

/**
 * POST /api/reports/extract
 *
 * AI Pipeline Steps 1–5:
 *   1. Authenticate user
 *   2. Check daily upload quota BEFORE calling AI
 *   3. Validate file type (JPG/PNG/PDF), size (<= 4 MB), and PDF page count (<= 3)
 *   4. Run Vision AI extraction in memory (file is NEVER saved to disk or cloud storage)
 *   5. Verify with Zod, coerce numbers, drop non-numeric rows, map aliases, retry once on bad JSON
 *
 * Returns extracted draft rows for human confirmation — NOTHING is saved to MongoDB yet.
 */
export async function POST(request: Request) {
  try {
    // 1. Auth check
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to upload a lab report." },
        { status: 401 }
      );
    }

    // 2. Daily limit check BEFORE any AI call
    await connectDB();
    const usage = await getDailyUsage(user.id);
    if (usage.remaining <= 0) {
      return NextResponse.json(
        {
          error: `You have reached your daily limit of ${usage.limit} lab reports. Please try again tomorrow.`,
          usage,
        },
        { status: 429 }
      );
    }

    // 3. Parse & validate uploaded file in memory
    const formData = await request.formData().catch(() => null);
    const file = formData?.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please select a JPG, PNG, or PDF lab report to upload." },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Only JPG, PNG, and PDF files are supported." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "File must be smaller than 4 MB. Try taking a closer photo or compressing it." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // Enforce max 3 pages for PDFs before calling the AI model
    if (file.type === "application/pdf") {
      try {
        const pdfDoc = await PDFDocument.load(buffer, {
          ignoreEncryption: true,
        });
        const pageCount = pdfDoc.getPageCount();
        if (pageCount > MAX_PDF_PAGES) {
          return NextResponse.json(
            {
              error: `PDF reports are limited to ${MAX_PDF_PAGES} pages (this file has ${pageCount} pages). Please upload only the test result pages.`,
            },
            { status: 400 }
          );
        }
      } catch {
        return NextResponse.json(
          { error: "Could not read this PDF file. Please ensure it is not corrupted or password-locked." },
          { status: 400 }
        );
      }
    }

    // 4 & 5. Vision AI Extraction + Zod Verification (with 1 smart retry)
    let verified;
    try {
      const firstRaw = await extractLabReportJSON({
        buffer,
        mimeType: file.type,
        systemPrompt: EXTRACTION_PROMPT_V2,
      });
      verified = parseAndVerifyExtraction(firstRaw);
    } catch (firstErr) {
      const firstMsg = firstErr instanceof Error ? firstErr.message : String(firstErr);

      if (firstMsg === "AI_TIMEOUT") {
        return NextResponse.json(
          { error: "Extraction timed out because the AI service was slow. Please try again." },
          { status: 504 }
        );
      }

      // Immediately surface provider config errors (e.g. deprecated AI_MODEL or invalid AI_API_KEY)
      if (
        firstMsg.includes("404") ||
        firstMsg.includes("NOT_FOUND") ||
        firstMsg.includes("API_KEY_INVALID") ||
        firstMsg.includes("401") ||
        firstMsg.includes("403")
      ) {
        console.error("AI provider configuration error during extraction:", firstMsg);
        return NextResponse.json(
          {
            error:
              "AI provider configuration error on the server. Please verify AI_MODEL (e.g. gemini-3.5-flash-lite) and AI_API_KEY in Vercel Environment Variables.",
          },
          { status: 502 }
        );
      }

      // Brief backoff if Gemini returned a temporary 503/429 high-demand spike
      const isTransientBusy =
        firstMsg.includes("503") ||
        firstMsg.includes("429") ||
        firstMsg.includes("UNAVAILABLE") ||
        firstMsg.includes("RESOURCE_EXHAUSTED");

      if (isTransientBusy) {
        await new Promise((r) => setTimeout(r, 2500));
      }

      // Retry once (with stricter JSON instruction if it was a parse/schema failure)
      try {
        const retryRaw = await extractLabReportJSON({
          buffer,
          mimeType: file.type,
          systemPrompt: isTransientBusy
            ? EXTRACTION_PROMPT_V2
            : EXTRACTION_PROMPT_V2 + EXTRACTION_STRICT_RETRY_SUFFIX,
        });
        verified = parseAndVerifyExtraction(retryRaw);
      } catch (retryErr) {
        const retryMsg = retryErr instanceof Error ? retryErr.message : String(retryErr);
        if (retryMsg === "AI_TIMEOUT") {
          return NextResponse.json(
            { error: "Extraction timed out. Please try again with a clearer, smaller image." },
            { status: 504 }
          );
        }
        if (
          retryMsg.includes("503") ||
          retryMsg.includes("429") ||
          retryMsg.includes("UNAVAILABLE") ||
          retryMsg.includes("RESOURCE_EXHAUSTED")
        ) {
          console.error("AI provider temporarily busy after retry:", retryMsg);
          return NextResponse.json(
            {
              error:
                "The AI vision service is temporarily busy due to high demand. Please wait 10 seconds and try again, or enter values manually.",
            },
            { status: 503 }
          );
        }
        console.error("Extraction failed after retry:", retryMsg);
        return NextResponse.json(
          {
            error:
              "We could not reliably read test values from this file. Please try a clearer, well-lit photo or click 'Enter Values Manually' below.",
          },
          { status: 502 }
        );
      }
    }

    // Map each extracted test name to its canonical key & normalized unit
    const mappedTests = verified.tests.map((row) => ({
      testKey: resolveTestKey(row.name),
      displayName: row.name,
      value: row.value,
      unit: normalizeUnit(row.unit),
      refLow: row.refLow,
      refHigh: row.refHigh,
      rawRangeText: row.rawRangeText,
      printedCritical: row.printedCritical,
    }));

    return NextResponse.json({
      reportDate: verified.reportDate ?? new Date().toISOString().slice(0, 10),
      labName: verified.labName,
      tests: mappedTests,
      droppedCount: verified.droppedCount,
      modelName: getAiModelName(),
      promptVersion: EXTRACTION_PROMPT_VERSION,
      usage,
    });
  } catch (err) {
    console.error(
      "Unexpected /api/reports/extract error:",
      err instanceof Error ? err.message : "unknown error"
    );
    return NextResponse.json(
      { error: "Something went wrong while extracting your report. Please try again." },
      { status: 500 }
    );
  }
}
