import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { feedbackSchema } from "@/lib/validators";
import { Report } from "@/models/Report";
import { Feedback } from "@/models/Feedback";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * POST /api/reports/:id/feedback
 * Saves or updates the user's feedback ("Was this explanation helpful?",
 * "Were the extracted values correct?", optional problem report comment).
 */
export async function POST(request: Request, context: RouteContext) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }

    const body = await request.json().catch(() => null);
    const parsed = feedbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid feedback data" },
        { status: 400 }
      );
    }

    await connectDB();

    // Verify ownership before recording feedback
    const report = await Report.findOne({ _id: id, userId: user.id })
      .select("_id")
      .lean();
    if (!report) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }

    const saved = await Feedback.findOneAndUpdate(
      { reportId: report._id, userId: user.id },
      {
        reportId: report._id,
        userId: user.id,
        helpful: parsed.data.helpful,
        extractionCorrect: parsed.data.extractionCorrect,
        comment: parsed.data.comment,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return NextResponse.json({
      id: saved._id.toString(),
      helpful: saved.helpful,
      extractionCorrect: saved.extractionCorrect,
      comment: saved.comment,
    });
  } catch (err) {
    console.error(
      "POST /api/reports/[id]/feedback error:",
      err instanceof Error ? err.message : err
    );
    return NextResponse.json(
      { error: "Unable to save feedback right now." },
      { status: 500 }
    );
  }
}
