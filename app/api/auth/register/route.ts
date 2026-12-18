import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { registerSchema } from "@/lib/validators";
import { User } from "@/models/User";
import { Person } from "@/models/Person";

const BCRYPT_ROUNDS = 10;

/**
 * POST /api/auth/register
 * Creates a new user account with a bcrypt-hashed password (cost 10)
 * and seeds a default "Me" person profile for tracking lab trends.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message ?? "Invalid input";
      return NextResponse.json({ error: firstIssue }, { status: 400 });
    }

    const { name, email, password, language } = parsed.data;

    await connectDB();

    const existing = await User.findOne({ email }).select("_id").lean();
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    const user = await User.create({
      name,
      email,
      passwordHash,
      language,
    });

    // Seed default "Me" person profile so reports & charts work immediately
    await Person.create({
      userId: user._id,
      label: "Me",
      isDefault: true,
    });

    return NextResponse.json(
      {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        language: user.language,
      },
      { status: 201 }
    );
  } catch (err) {
    // Handle race-condition duplicate key gracefully
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: number }).code === 11000
    ) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    console.error("Register error:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Unable to create your account right now. Please try again." },
      { status: 500 }
    );
  }
}
