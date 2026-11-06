import mongoose, { type InferSchemaType, type Model } from "mongoose";

const { Schema, model, models } = mongoose;

const AdminSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    /** bcrypt 雜湊後的密碼，絕不存明文 */
    passwordHash: { type: String, required: true },
    /** 每次登出 +1，token 內的版本號對不上就視為失效（讓登出在伺服器端真正生效） */
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export type Admin = InferSchemaType<typeof AdminSchema>;

export const AdminModel: Model<Admin> =
  (models.Admin as Model<Admin>) || model<Admin>("Admin", AdminSchema);
