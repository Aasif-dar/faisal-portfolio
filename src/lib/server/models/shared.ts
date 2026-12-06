import { Schema } from "mongoose";

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * An image used by a project, client or the site settings.
 *
 * `url` is either a Cloudinary delivery URL (with `publicId`) or a path to a
 * web copy shipped in /public (migrated content, no `publicId`). Width, height
 * and tone are what the public site needs to lay the artwork out before it
 * loads.
 */
export interface ImageAsset {
  url: string;
  publicId?: string | null;
  alt: string;
  caption?: string;
  width?: number;
  height?: number;
  /** Average colour, used to tint the artwork's mount. */
  tone?: string;
  /** Shaped artwork on a transparent background. */
  transparent?: boolean;
  displayOrder: number;
}

export const ImageAssetSchema = new Schema<ImageAsset>(
  {
    url: { type: String, required: true, trim: true, maxlength: 2048 },
    publicId: { type: String, default: null, trim: true, maxlength: 512 },
    alt: { type: String, default: "", trim: true, maxlength: 300 },
    caption: { type: String, trim: true, maxlength: 300 },
    width: { type: Number, min: 1 },
    height: { type: Number, min: 1 },
    tone: { type: String, match: /^#[0-9a-f]{6}$/i },
    transparent: { type: Boolean },
    displayOrder: { type: Number, default: 0 },
  },
  { _id: false },
);
