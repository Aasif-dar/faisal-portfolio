import { z } from "zod";

import { optionalText, slugSchema } from "./common";

export const categorySchema = z.object({
  name: z.string().trim().min(1, { error: "Enter a name." }).max(80),
  slug: slugSchema,
  description: optionalText(500),
  displayOrder: z.number().int().min(0).max(100_000).optional(),
  isActive: z.boolean().default(true),
});

export type CategoryFormValues = z.input<typeof categorySchema>;
export type CategoryInput = z.output<typeof categorySchema>;
