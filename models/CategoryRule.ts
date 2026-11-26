import { Schema, model, models, type Model, type Types } from "mongoose";

export interface ICategoryRule {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  keyword: string;
  category: string;
  priority: number;
  enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const categoryRuleSchema = new Schema<ICategoryRule>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    keyword: { type: String, required: true, trim: true, lowercase: true, maxlength: 60 },
    category: { type: String, required: true, trim: true, maxlength: 40 },
    priority: { type: Number, required: true, default: 10, min: 0, max: 100 },
    enabled: { type: Boolean, required: true, default: true },
  },
  { timestamps: true },
);

categoryRuleSchema.index({ user: 1, keyword: 1 }, { unique: true });
categoryRuleSchema.index({ user: 1, enabled: 1, priority: -1 });

export const CategoryRule: Model<ICategoryRule> =
  (models.CategoryRule as Model<ICategoryRule>) ||
  model<ICategoryRule>("CategoryRule", categoryRuleSchema);
