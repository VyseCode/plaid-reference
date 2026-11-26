import { Schema, model, models, type Model, type Types } from "mongoose";

export type CategorySource = "rule" | "user";

export interface ITransaction {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  account: Types.ObjectId;
  link: Types.ObjectId;
  providerTxnId: string;
  merchant: string;
  amount: number;
  date: Date;
  pending: boolean;
  category: string;
  categorySource: CategorySource;
  recategorizedAt: Date | null;
  currency: string;
  createdAt: Date;
  updatedAt: Date;
}

const transactionSchema = new Schema<ITransaction>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    account: {
      type: Schema.Types.ObjectId,
      ref: "Account",
      required: true,
    },
    link: {
      type: Schema.Types.ObjectId,
      ref: "Link",
      required: true,
    },
    providerTxnId: { type: String, required: true, trim: true },
    merchant: { type: String, required: true, trim: true, maxlength: 120 },
    amount: { type: Number, required: true },
    date: { type: Date, required: true },
    pending: { type: Boolean, required: true, default: false },
    category: { type: String, required: true, default: "Uncategorized", index: true },
    categorySource: {
      type: String,
      required: true,
      enum: ["rule", "user"],
      default: "rule",
    },
    recategorizedAt: { type: Date, default: null },
    currency: { type: String, required: true, default: "USD" },
  },
  { timestamps: true },
);

transactionSchema.index({ user: 1, providerTxnId: 1 }, { unique: true });
transactionSchema.index({ account: 1, providerTxnId: 1 }, { unique: true });
transactionSchema.index({ user: 1, date: -1 });
transactionSchema.index({ user: 1, category: 1, date: -1 });
transactionSchema.index({ user: 1, account: 1, date: -1 });
transactionSchema.index({ user: 1, pending: 1, date: -1 });
transactionSchema.index({ user: 1, merchant: 1 });
transactionSchema.index({ merchant: "text" });

export const Transaction: Model<ITransaction> =
  (models.Transaction as Model<ITransaction>) ||
  model<ITransaction>("Transaction", transactionSchema);
