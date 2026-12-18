import { beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";

/**
 * API Security, Validation & Cross-User Access Control Tests.
 *
 * Tests the actual Next.js Route Handlers for:
 *   - Unauthenticated access -> 401
 *   - Invalid inputs / bad file types / >4 MB files -> 400
 *   - Daily upload quota reached -> 429 BEFORE any AI call
 *   - Cross-user isolation (User B trying to read/delete User A's report) -> 404
 */

const mockGetCurrentUser = vi.fn();
const mockConnectDB = vi.fn();
const mockGetDailyUsage = vi.fn();
const mockExtractLabReportJSON = vi.fn();
const mockReportFindOne = vi.fn();
const mockReportFindOneAndDelete = vi.fn();

vi.mock("@/lib/auth", () => ({
  getCurrentUser: () => mockGetCurrentUser(),
}));

vi.mock("@/lib/db", () => ({
  connectDB: () => mockConnectDB(),
}));

vi.mock("@/lib/usage", () => ({
  getDailyUsage: (...args: unknown[]) => mockGetDailyUsage(...args),
  incrementDailyUsage: vi.fn(),
  DAILY_REPORT_LIMIT: 5,
}));

vi.mock("@/lib/ai", () => ({
  extractLabReportJSON: (...args: unknown[]) => mockExtractLabReportJSON(...args),
  getAiModelName: () => "gemini-3.5-flash-lite",
}));

vi.mock("@/models/Report", () => ({
  Report: {
    findOne: (...args: unknown[]) => mockReportFindOne(...args),
    findOneAndDelete: (...args: unknown[]) => mockReportFindOneAndDelete(...args),
  },
}));

vi.mock("@/models/Result", () => ({
  Result: {
    find: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([]) }),
    deleteMany: vi.fn().mockResolvedValue({}),
  },
}));

vi.mock("@/models/Feedback", () => ({
  Feedback: {
    findOne: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(null) }),
    deleteMany: vi.fn().mockResolvedValue({}),
  },
}));

vi.mock("@/models/Person", () => ({
  Person: {
    findOne: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(null) }),
  },
}));

import { GET as getReports, POST as createReport } from "@/app/api/reports/route";
import { POST as extractReport } from "@/app/api/reports/extract/route";
import { GET as getReportById, DELETE as deleteReportById } from "@/app/api/reports/[id]/route";
import { GET as getDashboardStats } from "@/app/api/dashboard/stats/route";
import { DELETE as deleteAccount } from "@/app/api/account/route";
import { POST as registerUser } from "@/app/api/auth/register/route";

describe("API Route Security, Validation & Authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockConnectDB.mockResolvedValue(undefined);
  });

  it("rejects unauthenticated requests to all protected endpoints with 401", async () => {
    mockGetCurrentUser.mockResolvedValue(null);

    const validId = new mongoose.Types.ObjectId().toString();
    const responses = await Promise.all([
      getReports(new Request("http://localhost/api/reports")),
      createReport(
        new Request("http://localhost/api/reports", {
          method: "POST",
          body: JSON.stringify({}),
        })
      ),
      extractReport(new Request("http://localhost/api/reports/extract", { method: "POST" })),
      getReportById(new Request(`http://localhost/api/reports/${validId}`), {
        params: Promise.resolve({ id: validId }),
      }),
      deleteReportById(
        new Request(`http://localhost/api/reports/${validId}`, { method: "DELETE" }),
        { params: Promise.resolve({ id: validId }) }
      ),
      getDashboardStats(),
      deleteAccount(),
    ]);

    for (const res of responses) {
      expect(res.status).toBe(401);
    }
  });

  it("rejects invalid registration input with 400 (short password & bad email)", async () => {
    const req = new Request("http://localhost/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "A",
        email: "invalid-email",
        password: "123",
      }),
    });

    const res = await registerUser(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBeTruthy();
  });

  it("rejects invalid POST /api/reports payload with empty test list (400)", async () => {
    mockGetCurrentUser.mockResolvedValue({
      id: new mongoose.Types.ObjectId().toString(),
      name: "Test User",
      email: "test@example.com",
      language: "en",
    });

    const req = new Request("http://localhost/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reportDate: "2026-10-01",
        labName: "Test Lab",
        tests: [],
      }),
    });

    const res = await createReport(req);
    expect(res.status).toBe(400);
  });

  it("enforces daily limit (429) BEFORE calling AI on /api/reports/extract", async () => {
    mockGetCurrentUser.mockResolvedValue({
      id: new mongoose.Types.ObjectId().toString(),
      name: "Quota User",
      email: "quota@example.com",
      language: "en",
    });
    mockGetDailyUsage.mockResolvedValue({
      used: 5,
      limit: 5,
      remaining: 0,
      date: "2026-12-18",
    });

    const form = new FormData();
    form.append("file", new File(["fake"], "report.jpg", { type: "image/jpeg" }));

    const req = new Request("http://localhost/api/reports/extract", {
      method: "POST",
      body: form,
    });

    const res = await extractReport(req);
    expect(res.status).toBe(429);
    expect(mockExtractLabReportJSON).not.toHaveBeenCalled();
  });

  it("rejects non-image/non-PDF files on /api/reports/extract with 400 and makes zero AI calls", async () => {
    mockGetCurrentUser.mockResolvedValue({
      id: new mongoose.Types.ObjectId().toString(),
      name: "Test User",
      email: "test@example.com",
      language: "en",
    });
    mockGetDailyUsage.mockResolvedValue({
      used: 0,
      limit: 5,
      remaining: 5,
      date: "2026-12-18",
    });

    const form = new FormData();
    form.append("file", new File(["hello"], "notes.txt", { type: "text/plain" }));

    const req = new Request("http://localhost/api/reports/extract", {
      method: "POST",
      body: form,
    });

    const res = await extractReport(req);
    expect(res.status).toBe(400);
    expect(mockExtractLabReportJSON).not.toHaveBeenCalled();
  });

  it("rejects oversized files (> 4 MB) on /api/reports/extract with 400 and makes zero AI calls", async () => {
    mockGetCurrentUser.mockResolvedValue({
      id: new mongoose.Types.ObjectId().toString(),
      name: "Test User",
      email: "test@example.com",
      language: "en",
    });
    mockGetDailyUsage.mockResolvedValue({
      used: 0,
      limit: 5,
      remaining: 5,
      date: "2026-12-18",
    });

    const bigBuffer = new Uint8Array(4 * 1024 * 1024 + 100);
    const form = new FormData();
    form.append("file", new File([bigBuffer], "huge.jpg", { type: "image/jpeg" }));

    const req = new Request("http://localhost/api/reports/extract", {
      method: "POST",
      body: form,
    });

    const res = await extractReport(req);
    expect(res.status).toBe(400);
    expect(mockExtractLabReportJSON).not.toHaveBeenCalled();
  });

  it("blocks cross-user access: User B cannot GET or DELETE User A's report (404)", async () => {
    const userBId = new mongoose.Types.ObjectId().toString();
    const userAReportId = new mongoose.Types.ObjectId().toString();

    mockGetCurrentUser.mockResolvedValue({
      id: userBId,
      name: "User B",
      email: "userb@example.com",
      language: "en",
    });

    // Mongoose returns null because the query scopes by { _id: userAReportId, userId: userBId }
    mockReportFindOne.mockReturnValue({ lean: vi.fn().mockResolvedValue(null) });
    mockReportFindOneAndDelete.mockResolvedValue(null);

    const getRes = await getReportById(
      new Request(`http://localhost/api/reports/${userAReportId}`),
      { params: Promise.resolve({ id: userAReportId }) }
    );
    expect(getRes.status).toBe(404);
    expect(mockReportFindOne).toHaveBeenCalledWith({
      _id: userAReportId,
      userId: userBId,
    });

    const delRes = await deleteReportById(
      new Request(`http://localhost/api/reports/${userAReportId}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: userAReportId }) }
    );
    expect(delRes.status).toBe(404);
    expect(mockReportFindOneAndDelete).toHaveBeenCalledWith({
      _id: userAReportId,
      userId: userBId,
    });
  });
});
