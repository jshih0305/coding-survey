import mongoose, { type InferSchemaType, type Model } from "mongoose";

const { Schema, model, models } = mongoose;

const LeadSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true, // 建立唯一索引
      trim: true,
      lowercase: true, // 避免 A@x.com / a@x.com 被當成不同人
    },
    answers: {
      type: [Number], // 每題選的選項索引（0 起算），對應 data/questions.ts
      default: [],
    },
    result: {
      type: String, // 分析全文
      default: "",
    },
    resultType: {
      type: String, // 風格代號
      default: "",
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export type Lead = InferSchemaType<typeof LeadSchema>;

// hot reload 時 model 已註冊過就直接沿用，避免 OverwriteModelError
export const LeadModel: Model<Lead> =
  (models.Lead as Model<Lead>) || model<Lead>("Lead", LeadSchema);
