import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/**
 * User account model.
 * Passwords are NEVER stored in plain text — only bcrypt hashes (cost 10+).
 */
const UserSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    language: {
      type: String,
      enum: ["en", "ur"],
      default: "en",
    },
  },
  { timestamps: true }
);

export type IUser = InferSchemaType<typeof UserSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const User: Model<IUser> =
  (mongoose.models.User as Model<IUser>) ||
  mongoose.model<IUser>("User", UserSchema);
