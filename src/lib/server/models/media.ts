import { type Model, model, models, Schema, type Types } from "mongoose";

/** Cloudinary folder that holds every upload: faisal-portfolio/projects, /clients and /profile. */
export const MEDIA_ROOT_FOLDER = "faisal-portfolio";
export const MEDIA_FOLDERS = ["projects", "clients", "profile"] as const;
export type MediaFolder = (typeof MEDIA_FOLDERS)[number];

/** An image uploaded to Cloudinary through the admin. */
export interface IMedia {
  _id: Types.ObjectId;
  publicId: string;
  /** Delivery URL of the original, built from the verified upload. */
  url: string;
  folder: MediaFolder;
  format: string;
  width: number;
  height: number;
  /** File size in bytes. */
  bytes: number;
  originalFilename?: string;
  alt?: string;
  /** Average colour, for mount tints and placeholders. */
  tone?: string;
  uploadedBy?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const MediaSchema = new Schema<IMedia>(
  {
    publicId: { type: String, required: true, unique: true, trim: true, maxlength: 512 },
    url: { type: String, required: true, trim: true, maxlength: 2048 },
    folder: { type: String, enum: MEDIA_FOLDERS, required: true },
    format: { type: String, required: true, lowercase: true, maxlength: 10 },
    width: { type: Number, required: true, min: 1 },
    height: { type: Number, required: true, min: 1 },
    bytes: { type: Number, required: true, min: 0 },
    originalFilename: { type: String, trim: true, maxlength: 255 },
    alt: { type: String, trim: true, maxlength: 300 },
    tone: { type: String, match: /^#[0-9a-f]{6}$/i },
    uploadedBy: { type: Schema.Types.ObjectId, ref: "Admin", default: null },
  },
  { timestamps: true },
);

MediaSchema.index({ createdAt: -1 });
MediaSchema.index({ folder: 1, createdAt: -1 });

export const MediaModel = (models.Media as Model<IMedia> | undefined) ?? model<IMedia>("Media", MediaSchema);
