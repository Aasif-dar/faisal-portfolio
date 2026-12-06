import { z } from "zod";

import { objectIdSchema } from "./common";

export const selectedWorkSchema = z
  .object({
    projectIds: z.array(objectIdSchema).max(12),
    limit: z.number().int().min(1, { error: "Show at least one project." }).max(12, { error: "Up to 12 projects." }),
  })
  .refine((v) => v.projectIds.length <= v.limit, {
    error: "More projects are selected than the limit allows.",
    path: ["projectIds"],
  })
  .refine((v) => new Set(v.projectIds).size === v.projectIds.length, {
    error: "A project is selected twice.",
    path: ["projectIds"],
  });

export type SelectedWorkInput = z.infer<typeof selectedWorkSchema>;
