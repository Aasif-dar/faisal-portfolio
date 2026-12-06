import { z } from "zod";

import { listQuerySchema, objectIdSchema, optionalText, slugSchema, websiteSchema } from "./common";

export const clientLogoSchema = z.object({
  url: z.string().trim().min(1).max(2048),
  publicId: z.string().trim().max(512).nullable().optional(),
  alt: z.string().trim().max(200).default(""),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
});

export const clientSchema = z.object({
  name: z.string().trim().min(1, { error: "Enter the client's name." }).max(120),
  slug: slugSchema,
  logo: clientLogoSchema.nullable().default(null),
  website: websiteSchema,
  description: optionalText(1000),
  associatedProjects: z.array(objectIdSchema).max(200).default([]),
  isPublished: z.boolean().default(true),
  displayOrder: z.number().int().min(0).max(100_000).optional(),
});

export type ClientFormValues = z.input<typeof clientSchema>;
export type ClientInput = z.output<typeof clientSchema>;

export const clientListQuerySchema = listQuerySchema.extend({
  status: z.enum(["all", "published", "hidden"]).default("all"),
});
