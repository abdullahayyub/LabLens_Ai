import { Usage } from "@/models/Usage";

/**
 * Per-user daily upload quota helper (max 5 lab reports per UTC day).
 * Checked server-side BEFORE any AI API call to protect free-tier API quota.
 */
export const DAILY_REPORT_LIMIT = 5;

export function getTodayUtcDate(): string {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

export async function getDailyUsage(userId: string): Promise<{
  used: number;
  limit: number;
  remaining: number;
  date: string;
}> {
  const date = getTodayUtcDate();
  const record = await Usage.findOne({ userId, date }).lean();
  const used = record?.reportCount ?? 0;

  return {
    used,
    limit: DAILY_REPORT_LIMIT,
    remaining: Math.max(0, DAILY_REPORT_LIMIT - used),
    date,
  };
}

export async function incrementDailyUsage(userId: string): Promise<void> {
  const date = getTodayUtcDate();
  await Usage.findOneAndUpdate(
    { userId, date },
    { $inc: { reportCount: 1 } },
    { upsert: true }
  );
}
