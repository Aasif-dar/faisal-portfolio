import { z } from "zod";

import { imageSchema, listQuerySchema, objectIdSchema, optionalText, slugSchema } from "./common";

export const projectSchema = z
  .object({
    title: z.string().trim().min(1, { error: "Enter a title." }).max(140, { error: "Keep the title under 140 characters." }),
    slug: slugSchema,
    category: objectIdSchema.or(z.literal("")).refine((v) => v !== "", { error: "Choose a category." }),
    shortDescription: optionalText(400),
    description: optionalText(8000),
    coverImage: imageSchema.nullable().default(null),
    galleryImages: z.array(imageSchema).max(60, { error: "A project can hold up to 60 images." }).default([]),
    client: objectIdSchema.nullable().default(null),
    projectYear: z
      .number({ error: "Enter a year." })
      .int()
      .min(1950, { error: "Enter a year after 1950." })
      .max(2100, { error: "Enter a realistic year." })
      .nullable()
      .default(null),
    projectType: optionalText(120),
    toolsUsed: z.array(z.string().trim().min(1).max(60)).max(20, { error: "Up to 20 tools." }).default([]),
    isPublished: z.boolean().default(false),
    isFeatured: z.boolean().default(false),
    displayOrder: z.number().int().min(0).max(100_000).optional(),
    seoTitle: optionalText(120),
    seoDescription: optionalText(320),
  })
  .superRefine((p, ctx) => {
    const urls = p.galleryImages.map((img) => img.url);
    if (new Set(urls).size !== urls.length) {
      ctx.addIssue({ code: "custom", path: ["galleryImages"], message: "The same image is in the gallery twice." });
    }
    if (p.isFeatured && !p.isPublished) {
      ctx.addIssue({ code: "custom", path: ["isFeatured"], message: "Only published projects can be selected work." });
    }
    if (!p.isPublished) return;
    if (!p.coverImage && p.galleryImages.length === 0) {
      ctx.addIssue({ code: "custom", path: ["coverImage"], message: "Add a cover image before publishing." });
    }
    if (p.coverImage && !p.coverImage.alt) {
      ctx.addIssue({ code: "custom", path: ["coverImage", "alt"], message: "Describe the cover image before publishing." });
    }
    p.galleryImages.forEach((img, i) => {
      if (!img.alt) {
        ctx.addIssue({ code: "custom", path: ["galleryImages", i, "alt"], message: "Describe this image before publishing." });
      }
    });
  });

export type ProjectFormValues = z.input<typeof projectSchema>;
export type ProjectInput = z.output<typeof projectSchema>;

export const projectListQuerySchema = listQuerySchema.extend({
  status: z.enum(["all", "published", "draft"]).default("all"),
  featured: z.enum(["true", "false"]).optional(),
  category: objectIdSchema.optional(),
  client: objectIdSchema.optional(),
  sort: z.enum(["order", "updated", "title", "year"]).default("order"),
});
export type ProjectListQuery = z.output<typeof projectListQuerySchema>;
