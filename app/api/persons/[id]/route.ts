import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Person } from "@/models/Person";
import { Report } from "@/models/Report";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * DELETE /api/persons/:id
 * Deletes a non-default family profile if it belongs to the user and has no saved reports.
 */
export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    await connectDB();

    const person = await Person.findOne({ _id: id, userId: user.id });
    if (!person) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    if (person.isDefault) {
      return NextResponse.json(
        { error: "Your primary profile cannot be deleted." },
        { status: 400 }
      );
    }

    const reportCount = await Report.countDocuments({
      personId: person._id,
      userId: user.id,
    });
    if (reportCount > 0) {
      return NextResponse.json(
        {
          error: `Delete this profile's ${reportCount} saved report(s) first before removing the profile.`,
        },
        { status: 400 }
      );
    }

    await person.deleteOne();
    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    console.error("DELETE /api/persons/[id] error:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Unable to remove this profile." },
      { status: 500 }
    );
  }
}
