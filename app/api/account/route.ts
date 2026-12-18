import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { Person } from "@/models/Person";
import { Report } from "@/models/Report";
import { Result } from "@/models/Result";
import { Feedback } from "@/models/Feedback";
import { Usage } from "@/models/Usage";
import { LoginAttempt } from "@/models/LoginAttempt";

/**
 * DELETE /api/account
 * Privacy Rule #8: Permanently deletes the logged-in user and ALL associated
 * data (results, feedback, reports, person profiles, usage counters, login attempts).
 */
export async function DELETE() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in" }, { status: 401 });
    }

    await connectDB();

    await Promise.all([
      Result.deleteMany({ userId: user.id }),
      Feedback.deleteMany({ userId: user.id }),
      Report.deleteMany({ userId: user.id }),
      Person.deleteMany({ userId: user.id }),
      Usage.deleteMany({ userId: user.id }),
      LoginAttempt.deleteOne({ email: user.email.toLowerCase() }),
      User.findByIdAndDelete(user.id),
    ]);

    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("DELETE /api/account error:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Unable to delete your account right now. Please try again." },
      { status: 500 }
    );
  }
}
