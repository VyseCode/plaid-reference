import { Schema, model, models, type Model, type Types } from "mongoose";

export type AccountType = "checking" | "savings" | "credit" | "investment";
export type AccountStatus = "active" | "unlinked";

export interface IAccount {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  link: Types.ObjectId;
  externalId: string;
  institutionSlug: string;
  institutionName: string;
  name: string;
  type: AccountType;
  mask: string;
  balance: number;
  availableBalance: number;
  currency: string;
  status: AccountStatus;
  lastSyncedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const accountSchema = new Schema<IAccount>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    link: {
      type: Schema.Types.ObjectId,
      ref: "Link",
      required: true,
      index: true,
    },
    externalId: { type: String, required: true, trim: true },
    institutionSlug: { type: String, required: true, index: true },
    institutionName: { type: String, required: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    type: {
      type: String,
      required: true,
      enum: ["checking", "savings", "credit", "investment"],
    },
    mask: { type: String, required: true, maxlength: 4 },
    balance: { type: Number, required: true, default: 0 },
    availableBalance: { type: Number, required: true, default: 0 },
    currency: { type: String, required: true, default: "USD" },
    status: {
      type: String,
      required: true,
      enum: ["active", "unlinked"],
      default: "active",
    },
    lastSyncedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

accountSchema.index({ user: 1, link: 1 });
accountSchema.index({ user: 1, type: 1, status: 1 });
accountSchema.index({ user: 1, institutionSlug: 1 });
accountSchema.index({ user: 1, createdAt: -1 });
accountSchema.index({ user: 1, externalId: 1 }, { unique: true });

export const Account: Model<IAccount> =
  (models.Account as Model<IAccount>) ||
  model<IAccount>("Account", accountSchema);
