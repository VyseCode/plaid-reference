import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IInstitution {
  _id: Types.ObjectId;
  slug: string;
  name: string;
  type: "bank" | "credit_union" | "card_issuer" | "brokerage";
  country: string;
  initials: string;
  primaryColor: string;
  capabilities: string[];
  createdAt: Date;
  updatedAt: Date;
}

const institutionSchema = new Schema<IInstitution>(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      required: true,
      enum: ["bank", "credit_union", "card_issuer", "brokerage"],
      index: true,
    },
    country: { type: String, required: true, default: "US" },
    initials: { type: String, required: true, maxlength: 3 },
    primaryColor: { type: String, required: true },
    capabilities: { type: [String], default: [] },
  },
  { timestamps: true },
);

institutionSchema.index({ name: 1 });
institutionSchema.index({ type: 1, name: 1 });

export const Institution: Model<IInstitution> =
  (models.Institution as Model<IInstitution>) ||
  model<IInstitution>("Institution", institutionSchema);
