import { type Model, model, models, Schema, type Types } from "mongoose";

import { SLUG_PATTERN } from "./shared";

export interface ClientLogo {
  url: string;
  publicId?: string | null;
  alt: string;
  width?: number;
  height?: number;
}

export interface IClient {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  logo?: ClientLogo | null;
  website?: string;
  description?: string;
  /** Projects made for this client. Kept in step with Project.client. */
  associatedProjects: Types.ObjectId[];
  isPublished: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const ClientLogoSchema = new Schema<ClientLogo>(
  {
    url: { type: String, required: true, trim: true, maxlength: 2048 },
    publicId: { type: String, default: null, trim: true, maxlength: 512 },
    alt: { type: String, default: "", trim: true, maxlength: 200 },
    width: { type: Number, min: 1 },
    height: { type: Number, min: 1 },
  },
  { _id: false },
);

const ClientSchema = new Schema<IClient>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true, match: SLUG_PATTERN, maxlength: 120 },
    logo: { type: ClientLogoSchema, default: null },
    website: { type: String, trim: true, maxlength: 2048 },
    description: { type: String, trim: true, maxlength: 1000 },
    associatedProjects: [{ type: Schema.Types.ObjectId, ref: "Project" }],
    isPublished: { type: Boolean, default: true },
    displayOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

ClientSchema.index({ isPublished: 1, displayOrder: 1 });
ClientSchema.index({ "logo.publicId": 1 });

export const ClientModel = (models.Client as Model<IClient> | undefined) ?? model<IClient>("Client", ClientSchema);
