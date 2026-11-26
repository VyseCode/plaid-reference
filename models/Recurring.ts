import { Schema, model, models, type Model, type Types } from "mongoose";

export type RecurringFrequency = "weekly" | "monthly" | "yearly";

export interface IRecurring {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  account: Types.ObjectId | null;
  merchant: string;
  category: string;
  amountCents: number;
  frequency: RecurringFrequency;
  dayOfMonth: number;
  occurrences: number;
  firstDate: Date;
  lastDate: Date;
  nextDate: Date;
  updatedAt: Date;
  createdAt: Date;
}

const recurringSchema = new Schema<IRecurring>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    account: { type: Schema.Types.ObjectId, ref: "Account", default: null },
    merchant: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, required: true, default: "Uncategorized" },
    amountCents: { type: Number, required: true },
    frequency: {
      type: String,
      required: true,
      enum: ["weekly", "monthly", "yearly"],
    },
    dayOfMonth: { type: Number, required: true, min: 1, max: 31 },
    occurrences: { type: Number, required: true, min: 2 },
    firstDate: { type: Date, required: true },
    lastDate: { type: Date, required: true },
    nextDate: { type: Date, required: true },
  },
  { timestamps: true },
);

recurringSchema.index({ user: 1, merchant: 1, frequency: 1 }, { unique: true });
recurringSchema.index({ user: 1, nextDate: 1 });

export const Recurring: Model<IRecurring> =
  (models.Recurring as Model<IRecurring>) ||
  model<IRecurring>("Recurring", recurringSchema);
