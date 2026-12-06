import { type Model, model, models, Schema, type Types } from "mongoose";

import { type ImageAsset, ImageAssetSchema, SLUG_PATTERN } from "./shared";

export interface IProject {
  _id: Types.ObjectId;
  title: string;
  slug: string;
  category: Types.ObjectId;
  /** One or two sentences, shown on cards. Only real, provided text. */
  shortDescription?: string;
  /** Longer write-up for the project page. */
  description?: string;
  /** The image that stands for the project on cards. */
  coverImage?: ImageAsset | null;
  /** Every piece shown on the project page, in order. */
  galleryImages: ImageAsset[];
  client?: Types.ObjectId | null;
  projectYear?: number | null;
  /** What the pieces are, e.g. "Social media posts". */
  projectType?: string;
  toolsUsed: string[];
  isPublished: boolean;
  publishedAt?: Date | null;
  /** Shown in the homepage's selected work. */
  isFeatured: boolean;
  /** Position within the selected work. */
  featuredOrder: number;
  /** Position in the full list of work. */
  displayOrder: number;
  seoTitle?: string;
  seoDescription?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ProjectSchema = new Schema<IProject>(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true, match: SLUG_PATTERN, maxlength: 140 },
    category: { type: Schema.Types.ObjectId, ref: "Category", required: true },
    shortDescription: { type: String, trim: true, maxlength: 400 },
    description: { type: String, trim: true, maxlength: 8000 },
    coverImage: { type: ImageAssetSchema, default: null },
    galleryImages: { type: [ImageAssetSchema], default: [] },
    client: { type: Schema.Types.ObjectId, ref: "Client", default: null },
    projectYear: { type: Number, min: 1950, max: 2100, default: null },
    projectType: { type: String, trim: true, maxlength: 120 },
    toolsUsed: { type: [{ type: String, trim: true, maxlength: 60 }], default: [] },
    isPublished: { type: Boolean, default: false },
    publishedAt: { type: Date, default: null },
    isFeatured: { type: Boolean, default: false },
    featuredOrder: { type: Number, default: 0 },
    displayOrder: { type: Number, default: 0 },
    seoTitle: { type: String, trim: true, maxlength: 120 },
    seoDescription: { type: String, trim: true, maxlength: 320 },
  },
  { timestamps: true },
);

ProjectSchema.index({ isPublished: 1, displayOrder: 1 });
ProjectSchema.index({ isPublished: 1, isFeatured: 1, featuredOrder: 1 });
ProjectSchema.index({ category: 1 });
ProjectSchema.index({ client: 1 });
ProjectSchema.index({ updatedAt: -1 });
ProjectSchema.index({ "coverImage.publicId": 1 });
ProjectSchema.index({ "galleryImages.publicId": 1 });

export const ProjectModel = (models.Project as Model<IProject> | undefined) ?? model<IProject>("Project", ProjectSchema);
