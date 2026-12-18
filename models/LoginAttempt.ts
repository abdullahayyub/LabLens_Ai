import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/**
 * Tracks failed login attempts per email for brute-force rate limiting:
 * maximum 5 failed attempts per 15-minute sliding window.
 */
const LoginAttemptSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    count: {
      type: Number,
      default: 0,
      min: 0,
    },
    windowStart: {
      type: Date,
      default: Date.now,
    },
  },
  { versionKey: false }
);

export type ILoginAttempt = InferSchemaType<typeof LoginAttemptSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const LoginAttempt: Model<ILoginAttempt> =
  (mongoose.models.LoginAttempt as Model<ILoginAttempt>) ||
  mongoose.model<ILoginAttempt>("LoginAttempt", LoginAttemptSchema);
