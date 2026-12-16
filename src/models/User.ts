import { Schema, model, models, type Model } from 'mongoose';

export interface UserAttrs {
  name: string;
  email: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<UserAttrs>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    // select: false keeps the hash out of every query unless asked for.
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true }
);

// models.User survives hot reload; calling model() twice throws OverwriteModelError.
export const User: Model<UserAttrs> =
  (models.User as Model<UserAttrs>) ?? model<UserAttrs>('User', UserSchema);