import { z } from "zod";

import { listQuerySchema } from "./common";

export const MEDIA_FOLDERS = ["projects", "clients", "profile"] as const;
export type MediaFolderName = (typeof MEDIA_FOLDERS)[number];

/** Uploads accepted by the dashboard. */
export const UPLOAD_RULES = {
  mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/avif", "image/svg+xml"],
  formats: ["jpg", "jpeg", "png", "webp", "avif", "svg"],
  maxBytes: 15 * 1024 * 1024,
  maxFiles: 20,
} as const;

export const signatureRequestSchema = z.object({
  folder: z.enum(MEDIA_FOLDERS),
});

/** What the browser reports back after uploading to Cloudinary. Verified on the server. */
export const registerUploadSchema = z.object({
  public_id: z.string().trim().min(1).max(512),
  version: z.coerce.number().int().positive(),
  signature: z.string().trim().regex(/^[a-f0-9]{40,64}$/i),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  format: z.string().trim().toLowerCase().max(10),
  bytes: z.number().int().min(0),
  original_filename: z.string().trim().max(255).optional(),
  folder: z.enum(MEDIA_FOLDERS),
  alt: z.string().trim().max(300).optional(),
});

export const mediaListQuerySchema = listQuerySchema.extend({
  folder: z.enum(["all", ...MEDIA_FOLDERS]).default("all"),
  usage: z.enum(["all", "used", "unused"]).default("all"),
});

export const mediaPatchSchema = z.object({
  alt: z.string().trim().max(300),
});
