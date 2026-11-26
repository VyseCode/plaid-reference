import { Schema, model, models, type Model, type Types } from "mongoose";

export type LinkStatus = "active" | "needs_reconnect" | "unlinked";

export interface ILink {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  institutionSlug: string;
  institutionName: string;
  accessToken: string;
  status: LinkStatus;
  linkedAt: Date;
  lastSyncedAt: Date | null;
  syncCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const linkSchema = new Schema<ILink>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    institutionSlug: { type: String, required: true, lowercase: true, trim: true },
    institutionName: { type: String, required: true, trim: true },
    accessToken: { type: String, required: true, select: false },
    status: {
      type: String,
      required: true,
      enum: ["active", "needs_reconnect", "unlinked"],
      default: "active",
      index: true,
    },
    linkedAt: { type: Date, required: true, default: Date.now },
    lastSyncedAt: { type: Date, default: null },
    syncCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

linkSchema.index({ user: 1, institutionSlug: 1 }, { unique: true });
linkSchema.index({ user: 1, status: 1, updatedAt: -1 });

export const Link: Model<ILink> =
  (models.Link as Model<ILink>) || model<ILink>("Link", linkSchema);
