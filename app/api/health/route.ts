import { NextResponse } from "next/server";

/**
 * Simple health-check endpoint confirming that the Next.js Node.js
 * serverless backend is live and responding cleanly.
 * Never exposes secrets or environment variable values.
 */
export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "LabLens AI",
    timestamp: new Date().toISOString(),
  });
}
