import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/**
 * Saved lab report header and plain-language summary.
 * Original uploaded images/PDFs are NEVER stored here (privacy by design).
 * Every query MUST filter by `userId`.
 */
const ReportSchema = new Schema(
  {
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
    reportDate: {
      type: Date,
      required: true,
      index: true,
    },
    labName: {
      type: String,
      default: "",
      trim: true,
      maxlength: 120,
    },
    status: {
      type: String,
      enum: ["confirmed", "explained"],
      default: "explained",
    },
    summary: {
      type: String,
      default: "",
    },
    summaryUr: {
      type: String,
      default: "",
    },
    questions: {
      type: [String],
      default: [],
    },
    questionsUr: {
      type: [String],
      default: [],
    },
    // Computed deterministically in code (lib/flags.ts), never by the LLM
    criticalBanner: {
      type: Boolean,
      default: false,
    },
    criticalReasons: {
      type: [String],
      default: [],
    },
    modelName: {
      type: String,
      default: "",
    },
    promptVersion: {
      type: String,
      default: "v2",
    },
    // Tracks real-world extraction accuracy from human confirmation edits
    fieldsCorrectedCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalFields: {
      type: Number,
      default: 0,
      min: 0,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { versionKey: false }
);

ReportSchema.index({ userId: 1, reportDate: -1 });
ReportSchema.index({ userId: 1, personId: 1, reportDate: -1 });

export type IReport = InferSchemaType<typeof ReportSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Report: Model<IReport> =
  (mongoose.models.Report as Model<IReport>) ||
  mongoose.model<IReport>("Report", ReportSchema);
