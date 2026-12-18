import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Person } from "@/models/Person";
import { createPersonSchema } from "@/lib/validators";

/**
 * GET /api/persons
 * Lists all person profiles belonging to the logged-in user (e.g. "Me", "Mother").
 * Automatically ensures a default "Me" profile exists.
 */
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in" }, { status: 401 });
    }

    await connectDB();
    let persons = await Person.find({ userId: user.id })
      .sort({ isDefault: -1, createdAt: 1 })
      .lean();

    if (persons.length === 0) {
      const created = await Person.create({
        userId: user.id,
        label: "Me",
        isDefault: true,
      });
      persons = [created.toObject()];
    }

    return NextResponse.json({
      persons: persons.map((p) => ({
        id: p._id.toString(),
        label: p.label,
        isDefault: Boolean(p.isDefault),
      })),
    });
  } catch (err) {
    console.error("GET /api/persons error:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Unable to load person profiles." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/persons
 * Adds a new family member profile (e.g. "Mother", "Father") so trends never mix.
 */
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = createPersonSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid profile name" },
        { status: 400 }
      );
    }

    await connectDB();

    const count = await Person.countDocuments({ userId: user.id });
    if (count >= 10) {
      return NextResponse.json(
        { error: "You can create up to 10 person profiles." },
        { status: 400 }
      );
    }

    const created = await Person.create({
      userId: user.id,
      label: parsed.data.label,
      isDefault: false,
    });

    return NextResponse.json(
      {
        id: created._id.toString(),
        label: created.label,
        isDefault: false,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/persons error:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Unable to create profile right now." },
      { status: 500 }
    );
  }
}
