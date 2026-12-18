import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Person } from "@/models/Person";
import { Result } from "@/models/Result";

/**
 * GET /api/tests?personId=
 * Lists distinct canonical tests tracked for the chosen person profile
 * so the History Charts dropdown is always driven by real stored data.
 */
export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const requestedPersonId = (searchParams.get("personId") ?? "").trim();

    await connectDB();

    let person =
      requestedPersonId && mongoose.isValidObjectId(requestedPersonId)
        ? await Person.findOne({ _id: requestedPersonId, userId: user.id }).lean()
        : null;

    if (!person) {
      person = await Person.findOne({ userId: user.id })
        .sort({ isDefault: -1, createdAt: 1 })
        .lean();
    }

    if (!person) {
      return NextResponse.json({ tests: [], personId: null });
    }

    const aggregated = await Result.aggregate([
      {
        $match: {
          userId: new mongoose.Types.ObjectId(user.id),
          personId: person._id,
        },
      },
      { $sort: { reportDate: -1 } },
      {
        $group: {
          _id: "$testKey",
          displayName: { $first: "$displayName" },
          count: { $sum: 1 },
          latestValue: { $first: "$value" },
          latestUnit: { $first: "$unit" },
          latestFlag: { $first: "$flag" },
          latestDate: { $first: "$reportDate" },
        },
      },
      { $sort: { count: -1, displayName: 1 } },
    ]);

    return NextResponse.json({
      personId: person._id.toString(),
      tests: aggregated.map((t) => ({
        testKey: t._id as string,
        displayName: t.displayName as string,
        count: t.count as number,
        latestValue: t.latestValue as number,
        latestUnit: (t.latestUnit as string) ?? "",
        latestFlag: t.latestFlag as string,
        latestDate: new Date(t.latestDate).toISOString(),
      })),
    });
  } catch (err) {
    console.error("GET /api/tests error:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Unable to load tracked tests right now." },
      { status: 500 }
    );
  }
}
