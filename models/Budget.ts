import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IBudget {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  category: string;
  month: string;
  limitCents: number;
  alertThreshold: number;
  createdAt: Date;
  updatedAt: Date;
}

const budgetSchema = new Schema<IBudget>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    category: { type: String, required: true, trim: true, maxlength: 40 },
    month: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}$/,
    },
    limitCents: { type: Number, required: true, min: 1 },
    alertThreshold: { type: Number, required: true, default: 0.8, min: 0.1, max: 1 },
  },
  { timestamps: true },
);

budgetSchema.index({ user: 1, category: 1, month: 1 }, { unique: true });
budgetSchema.index({ user: 1, month: 1, createdAt: -1 });

export const Budget: Model<IBudget> =
  (models.Budget as Model<IBudget>) || model<IBudget>("Budget", budgetSchema);
