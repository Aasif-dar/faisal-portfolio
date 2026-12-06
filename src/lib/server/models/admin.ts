import { type Model, model, models, Schema, type Types } from "mongoose";

export const ADMIN_ROLES = ["owner", "admin"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export interface IAdmin {
  _id: Types.ObjectId;
  name: string;
  email: string;
  /** bcrypt hash. Never selected unless asked for explicitly. */
  passwordHash: string;
  role: AdminRole;
  isActive: boolean;
  lastLogin?: Date | null;
  /** Bumped on password change: sessions signed with an older value stop working. */
  sessionVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

const AdminSchema = new Schema<IAdmin>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ADMIN_ROLES, default: "admin" },
    isActive: { type: Boolean, default: true },
    lastLogin: { type: Date, default: null },
    sessionVersion: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.passwordHash;
        return ret;
      },
    },
  },
);

export const AdminModel = (models.Admin as Model<IAdmin> | undefined) ?? model<IAdmin>("Admin", AdminSchema);
