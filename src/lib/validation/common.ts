import { z } from "zod";

/**
 * Validation shared by the API (authoritative) and the admin forms (for
 * immediate feedback). Server-side checks that need the database, like slug
 * uniqueness or whether a category exists, live in the services.
 */

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const objectIdSchema = z.string().regex(/^[a-f0-9]{24}$/i, { error: "Invalid identifier." });

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, { error: "Enter a slug." })
  .max(140, { error: "Keep the slug under 140 characters." })
  .regex(SLUG_PATTERN, { error: "Use lowercase letters, numbers and single hyphens." });

/** Optional text: trimmed, empty allowed. */
export const optionalText = (max: number) =>
  z.string().trim().max(max, { error: `Keep this under ${max} characters.` }).optional().default("");

/** Root-relative path to a shipped file, or an http(s) URL. */
const urlOrPath = z
  .string()
  .trim()
  .min(1)
  .max(2048)
  .refine((v) => (v.startsWith("/") && !v.startsWith("//")) || /^https?:\/\/[^\s]+$/.test(v), {
    error: "Invalid image address.",
  });

export const imageSchema = z.object({
  url: urlOrPath,
  publicId: z.string().trim().max(512).nullable().optional(),
  alt: z.string().trim().max(300, { error: "Keep alt text under 300 characters." }).default(""),
  caption: z.string().trim().max(300, { error: "Keep captions under 300 characters." }).optional().default(""),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  tone: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i)
    .optional(),
  transparent: z.boolean().optional(),
  displayOrder: z.number().int().min(0).default(0),
});
export type ImageInput = z.input<typeof imageSchema>;
export type ImageValue = z.output<typeof imageSchema>;

export const websiteSchema = z
  .string()
  .trim()
  .max(2048)
  .refine((v) => v === "" || /^https?:\/\/[^\s.]+\.[^\s]+$/.test(v), { error: "Enter a full address, starting with https://." })
  .default("");

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().max(100).optional(),
});

export const reorderSchema = z.object({
  order: z.array(objectIdSchema).min(1).max(500),
});
