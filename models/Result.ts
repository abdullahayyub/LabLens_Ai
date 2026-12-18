import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/**
 * Individual confirmed lab test row belonging to a Report.
 * Indexed by (userId, personId, testKey, reportDate) for fast history charts
 * and previous-value trend lookups.
 */
const ResultSchema = new Schema(
  {
    reportId: {
      type: Schema.Types.ObjectId,
      ref: "Report",
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    personId: {
      type: Schema.Types.ObjectId,
      ref: "Person",
      required: true,
      index: true,
    },
    // Canonical key from lib/testAliases.ts (e.g. "hemoglobin", "hba1c")
    testKey: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    displayName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    value: {
      type: Number,
      required: true,
    },
    unit: {
      type: String,
      default: "",
      trim: true,
      maxlength: 40,
    },
    // Printed reference bounds ONLY — null when missing on the report
    refLow: {
      type: Number,
      default: null,
    },
    refHigh: {
      type: Number,
      default: null,
    },
    rawRangeText: {
      type: String,
      default: "",
      trim: true,
    },
    // Computed deterministically in lib/flags.ts
    flag: {
      type: String,
      enum: ["low", "normal", "high", "no_range"],
      required: true,
    },
    isCritical: {
      type: Boolean,
      default: false,
    },
    // Computed deterministically in lib/trends.ts when units match
    trend: {
      type: String,
      enum: ["rising", "falling", "stable", "first", "unit_mismatch"],
      default: "first",
    },
    previousValue: {
      type: Number,
      default: null,
    },
    explanation: {
      type: String,
      default: "",
    },
    explanationUr: {
      type: String,
      default: "",
    },
    reportDate: {
      type: Date,
      required: true,
      index: true,
    },
  },
  { versionKey: false }
);

// Compound index for chart queries and previous-value lookups
ResultSchema.index({ userId: 1, personId: 1, testKey: 1, reportDate: 1 });

export type IResult = InferSchemaType<typeof ResultSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Result: Model<IResult> =
  (mongoose.models.Result as Model<IResult>) ||
  mongoose.model<IResult>("Result", ResultSchema);
