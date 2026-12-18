import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { changePasswordSchema, updateProfileSchema } from "@/lib/validators";
import { User } from "@/models/User";

const BCRYPT_ROUNDS = 10;

/**
 * GET /api/profile
 * Returns the logged-in user's profile details (never returns passwordHash).
 */
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in" }, { status: 401 });
    }

    await connectDB();
    const doc = await User.findById(user.id)
      .select("name email language createdAt")
      .lean();
    if (!doc) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    return NextResponse.json({
      id: doc._id.toString(),
      name: doc.name,
      email: doc.email,
      language: doc.language,
      createdAt: doc.createdAt.toISOString(),
    });
  } catch (err) {
    console.error("GET /api/profile error:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Unable to load profile." },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/profile
 * Updates name/language preference OR changes password (verifying currentPassword).
 */
export async function PATCH(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    await connectDB();

    // Password change flow
    if ("currentPassword" in body || "newPassword" in body) {
      const parsedPw = changePasswordSchema.safeParse(body);
      if (!parsedPw.success) {
        return NextResponse.json(
          { error: parsedPw.error.issues[0]?.message ?? "Invalid password input" },
          { status: 400 }
        );
      }

      const dbUser = await User.findById(user.id).select("passwordHash");
      if (!dbUser) {
        return NextResponse.json({ error: "Account not found" }, { status: 404 });
      }

      const matches = await bcrypt.compare(
        parsedPw.data.currentPassword,
        dbUser.passwordHash
      );
      if (!matches) {
        return NextResponse.json(
          { error: "Your current password is incorrect." },
          { status: 400 }
        );
      }

      dbUser.passwordHash = await bcrypt.hash(
        parsedPw.data.newPassword,
        BCRYPT_ROUNDS
      );
      await dbUser.save();

      return NextResponse.json({ passwordUpdated: true });
    }

    // Name / Language update flow
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid profile input" },
        { status: 400 }
      );
    }

    const updates: Record<string, unknown> = {};
    if (parsed.data.name !== undefined) updates.name = parsed.data.name;
    if (parsed.data.language !== undefined) updates.language = parsed.data.language;

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "No changes provided" }, { status: 400 });
    }

    const updated = await User.findByIdAndUpdate(user.id, updates, {
      new: true,
    })
      .select("name email language")
      .lean();

    if (!updated) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    return NextResponse.json({
      id: updated._id.toString(),
      name: updated.name,
      email: updated.email,
      language: updated.language,
    });
  } catch (err) {
    console.error("PATCH /api/profile error:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Unable to update your settings right now." },
      { status: 500 }
    );
  }
}
