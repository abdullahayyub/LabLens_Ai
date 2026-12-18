import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { normalizeUnit, unitsMatch } from "@/lib/testAliases";
import { Person } from "@/models/Person";
import { Report } from "@/models/Report";
import { Result } from "@/models/Result";

type RouteContext = { params: Promise<{ testKey: string }> };

/**
 * GET /api/tests/:testKey/history?personId=&unit=
 *
 * Returns chronological readings for one canonical test belonging to the
 * logged-in user and selected person profile.
 *
 * SAFETY & ACCURACY RULE:
 * Never mix readings with incompatible units (e.g. mg/dL vs mmol/L) on the same
 * chart axis. Defaults to the unit of the most recent reading (or requested ?unit=),
 * and reports how many readings were excluded due to a different unit.
 */
export async function GET(request: Request, context: RouteContext) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in" }, { status: 401 });
    }

    const { testKey } = await context.params;
    const cleanKey = decodeURIComponent(testKey).trim().toLowerCase();
    if (!cleanKey) {
      return NextResponse.json({ error: "Invalid test key" }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const requestedPersonId = (searchParams.get("personId") ?? "").trim();
    const requestedUnit = (searchParams.get("unit") ?? "").trim();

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
      return NextResponse.json({
        testKey: cleanKey,
        displayName: cleanKey,
        primaryUnit: "",
        availableUnits: [],
        unitMismatchCount: 0,
        refBand: { refLow: null, refHigh: null },
        points: [],
      });
    }

    const rows = await Result.find({
      userId: user.id,
      personId: person._id,
      testKey: cleanKey,
    })
      .sort({ reportDate: 1 })
      .lean();

    if (rows.length === 0) {
      return NextResponse.json({
        testKey: cleanKey,
        displayName: cleanKey,
        primaryUnit: "",
        availableUnits: [],
        unitMismatchCount: 0,
        refBand: { refLow: null, refHigh: null },
        points: [],
      });
    }

    // Collect distinct normalized units across all readings
    const unitSet = new Set<string>();
    for (const r of rows) {
      unitSet.add(normalizeUnit(r.unit));
    }
    const availableUnits = Array.from(unitSet);

    // Choose requested unit if valid, otherwise the most recent reading's unit
    const latestRow = rows[rows.length - 1];
    const primaryUnit =
      requestedUnit && availableUnits.some((u) => unitsMatch(u, requestedUnit))
        ? normalizeUnit(requestedUnit)
        : normalizeUnit(latestRow.unit);

    const matchingRows = rows.filter((r) => unitsMatch(r.unit, primaryUnit));
    const unitMismatchCount = rows.length - matchingRows.length;

    // Fetch lab names for tooltip context
    const reportIds = matchingRows.map((r) => r.reportId);
    const reports = await Report.find({
      _id: { $in: reportIds },
      userId: user.id,
    })
      .select("_id labName")
      .lean();
    const labNameMap = new Map(
      reports.map((rep) => [rep._id.toString(), rep.labName || "Lab Report"])
    );

    // Use the latest matching reading that has a printed reference band for shading
    let refLow: number | null = null;
    let refHigh: number | null = null;
    for (let i = matchingRows.length - 1; i >= 0; i -= 1) {
      const r = matchingRows[i];
      if (r.refLow !== null || r.refHigh !== null) {
        refLow = r.refLow ?? null;
        refHigh = r.refHigh ?? null;
        break;
      }
    }

    return NextResponse.json({
      testKey: cleanKey,
      displayName: latestRow.displayName,
      personLabel: person.label,
      primaryUnit,
      availableUnits,
      unitMismatchCount,
      refBand: { refLow, refHigh },
      points: matchingRows.map((r) => ({
        reportId: r.reportId.toString(),
        reportDate: r.reportDate.toISOString(),
        dateLabel: r.reportDate.toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "2-digit",
        }),
        labName: labNameMap.get(r.reportId.toString()) ?? "Lab Report",
        value: r.value,
        unit: normalizeUnit(r.unit),
        refLow: r.refLow ?? null,
        refHigh: r.refHigh ?? null,
        rawRangeText: r.rawRangeText ?? "",
        flag: r.flag,
      })),
    });
  } catch (err) {
    console.error(
      "GET /api/tests/[testKey]/history error:",
      err instanceof Error ? err.message : err
    );
    return NextResponse.json(
      { error: "Unable to load chart history right now." },
      { status: 500 }
    );
  }
}
