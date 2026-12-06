import "server-only";

import type { Types } from "mongoose";

import type { ImageDTO, RefDTO } from "@/lib/admin-types";
import type { ImageValue } from "@/lib/validation/common";

import type { ImageAsset } from "../models";

export const iso = (date?: Date | null) => (date ? new Date(date).toISOString() : null);

export const idOf = (value: Types.ObjectId | string | { _id: Types.ObjectId } | null | undefined) =>
  value == null ? null : typeof value === "object" && "_id" in value ? String(value._id) : String(value);

export function imageDTO(image: ImageAsset | null | undefined): ImageDTO | null {
  if (!image?.url) return null;
  return {
    url: image.url,
    publicId: image.publicId ?? null,
    alt: image.alt ?? "",
    caption: image.caption ?? "",
    ...(image.width && { width: image.width }),
    ...(image.height && { height: image.height }),
    ...(image.tone && { tone: image.tone }),
    ...(image.transparent && { transparent: true }),
    displayOrder: image.displayOrder ?? 0,
  };
}

/** Validated image input → what is stored. Empty optional values are dropped. */
export function imageAsset(image: ImageValue, displayOrder = image.displayOrder): ImageAsset {
  return {
    url: image.url,
    publicId: image.publicId || null,
    alt: image.alt,
    ...(image.caption && { caption: image.caption }),
    ...(image.width && { width: image.width }),
    ...(image.height && { height: image.height }),
    ...(image.tone && { tone: image.tone }),
    ...(image.transparent && { transparent: true }),
    displayOrder,
  };
}

type RefDoc = { _id: Types.ObjectId; name?: string; title?: string; slug: string };

export function refDTO(doc: RefDoc | Types.ObjectId | null | undefined): RefDTO | null {
  if (!doc || !("slug" in doc)) return null;
  return { id: String(doc._id), name: doc.name ?? doc.title ?? "", slug: doc.slug };
}

/** For regex search on user input. */
export function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Cloudinary public IDs held by a set of images. */
export function publicIdsOf(...images: (ImageAsset | ImageDTO | ImageValue | null | undefined)[]) {
  return images.map((img) => img?.publicId).filter((id): id is string => Boolean(id));
}
