import { z } from "zod";

import { adminRoute, ok, publicRoute, readJson, readQuery } from "@/lib/server/api";
import { getCurrentAdmin } from "@/lib/server/auth";
import { createProject, listProjects, reorderProjects } from "@/lib/server/services/projects";
import { publicProjectSummary } from "@/lib/server/services/public";
import { reorderSchema } from "@/lib/validation/common";
import { projectListQuerySchema } from "@/lib/validation/project";

/** List projects. Admins see drafts and every field; everyone else, published projects only. */
export const GET = publicRoute(async (request) => {
  const query = readQuery(request, projectListQuerySchema);
  if (await getCurrentAdmin()) return ok(await listProjects(query));

  const page = await listProjects({ ...query, status: "published" });
  return ok({ ...page, items: page.items.map(publicProjectSummary) });
});

export const POST = adminRoute(async (request) => {
  const project = await createProject(await readJson(request, z.unknown()));
  return ok(project, "Project created.", { status: 201 });
});

/** Reorder the full list of work: { order: [id, …] }. */
export const PATCH = adminRoute(async (request) => {
  const { order } = await readJson(request, reorderSchema);
  await reorderProjects(order);
  return ok(null, "Order saved.");
});
