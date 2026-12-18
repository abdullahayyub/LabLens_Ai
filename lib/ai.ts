import { GoogleGenAI } from "@google/genai";

/**
 * SINGLE AI PROVIDER ADAPTER (lib/ai.ts)
 *
 * ALL provider-specific SDK code lives strictly in this file, configured via
 * environment variables `AI_API_KEY` and `AI_MODEL`.
 *
 * To switch AI providers (e.g. Gemini -> OpenAI / Anthropic / OpenRouter),
 * ONLY this file needs to be edited — zero other files import the AI SDK.
 */

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_TIMEOUT_MS = 45_000; // Leaves headroom under Vercel Hobby 60s maxDuration

export function getAiModelName(): string {
  return process.env.AI_MODEL?.trim() || DEFAULT_MODEL;
}

function getClient(): GoogleGenAI {
  const apiKey = process.env.AI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "AI_API_KEY environment variable is not configured. Add it to .env.local and Vercel Project Settings."
    );
  }
  return new GoogleGenAI({ apiKey });
}

/**
 * Safely extracts and parses a JSON object from an LLM text response,
 * stripping optional markdown fences if a model includes them.
 */
function parseJsonFromModelText(rawText: string): unknown {
  const trimmed = rawText.trim();
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error("Model response did not contain a valid JSON object.");
  }
  const jsonSlice = trimmed.slice(firstBrace, lastBrace + 1);
  return JSON.parse(jsonSlice);
}

/**
 * Wraps an async AI call with a clear timeout so slow network/model calls
 * return a friendly error instead of hitting an unhandled serverless 504.
 */
async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error("AI_TIMEOUT"));
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * AI Call 1: Vision Extraction (Image or PDF buffer -> structured JSON).
 * File bytes are sent directly from memory and never written to disk.
 */
export async function extractLabReportJSON(input: {
  buffer: Buffer;
  mimeType: string;
  systemPrompt: string;
  timeoutMs?: number;
}): Promise<unknown> {
  const client = getClient();
  const model = getAiModelName();
  const base64Data = input.buffer.toString("base64");

  const response = await withTimeout(
    client.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType: input.mimeType,
                data: base64Data,
              },
            },
            {
              text: "Extract the laboratory test rows from this report following the system instructions. Return strict JSON only.",
            },
          ],
        },
      ],
      config: {
        systemInstruction: input.systemPrompt,
        temperature: 0.1, // Low temperature for faithful transcription
        maxOutputTokens: 4096,
        responseMimeType: "application/json",
      },
    }),
    input.timeoutMs ?? DEFAULT_TIMEOUT_MS
  );

  const text = response.text ?? "";
  return parseJsonFromModelText(text);
}

/**
 * AI Call 2 (and Urdu translation): Text-only structured JSON generation.
 * Receives ONLY sanitized non-PII JSON data (confirmed values, flags, trends).
 */
export async function generateStructuredJSON(input: {
  systemPrompt: string;
  userPayload: string;
  timeoutMs?: number;
  maxOutputTokens?: number;
}): Promise<unknown> {
  const client = getClient();
  const model = getAiModelName();

  const response = await withTimeout(
    client.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: [{ text: input.userPayload }],
        },
      ],
      config: {
        systemInstruction: input.systemPrompt,
        temperature: 0.3,
        maxOutputTokens: input.maxOutputTokens ?? 4096,
        responseMimeType: "application/json",
      },
    }),
    input.timeoutMs ?? DEFAULT_TIMEOUT_MS
  );

  const text = response.text ?? "";
  return parseJsonFromModelText(text);
}
