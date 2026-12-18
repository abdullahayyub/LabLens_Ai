import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/**
 * Person profile belonging to a user (e.g. "Me", "Mother", "Father").
 * Keeps lab trends separated per family member so history charts never mix
 * two different people's values.
 */
const PersonSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    label: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { versionKey: false }
);

PersonSchema.index({ userId: 1, createdAt: 1 });

export type IPerson = InferSchemaType<typeof PersonSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Person: Model<IPerson> =
  (mongoose.models.Person as Model<IPerson>) ||
  mongoose.model<IPerson>("Person", PersonSchema);
