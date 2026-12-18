import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/**
 * Per-user daily upload quota tracker (max 5 reports/day).
 * Checked server-side BEFORE making any AI call to protect API quota.
 */
const UsageSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // Date string in YYYY-MM-DD format (UTC)
    date: {
      type: String,
      required: true,
    },
    reportCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { versionKey: false }
);

UsageSchema.index({ userId: 1, date: 1 }, { unique: true });

export type IUsage = InferSchemaType<typeof UsageSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Usage: Model<IUsage> =
  (mongoose.models.Usage as Model<IUsage>) ||
  mongoose.model<IUsage>("Usage", UsageSchema);
