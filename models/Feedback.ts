import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/**
 * User feedback on a saved report ("Was this explanation helpful?"
 * and "Were the extracted values correct?"). Summarized on the Dashboard.
 */
const FeedbackSchema = new Schema(
  {
    reportId: {
      type: Schema.Types.ObjectId,
      ref: "Report",
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    helpful: {
      type: Boolean,
      required: true,
    },
    extractionCorrect: {
      type: Boolean,
      required: true,
    },
    comment: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { versionKey: false }
);

// One feedback entry per user per report (updates overwrite cleanly)
FeedbackSchema.index({ reportId: 1, userId: 1 }, { unique: true });

export type IFeedback = InferSchemaType<typeof FeedbackSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Feedback: Model<IFeedback> =
  (mongoose.models.Feedback as Model<IFeedback>) ||
  mongoose.model<IFeedback>("Feedback", FeedbackSchema);
