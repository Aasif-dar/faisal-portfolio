import { z } from "zod";

import { adminRoute, ok, readJson } from "@/lib/server/api";
import { deleteProject, getProject, updateProject } from "@/lib/server/services/projects";

type Context = RouteContext<"/api/projects/[id]">;

export const GET = adminRoute<Context>(async (_request, { params }) => {
  return ok(await getProject((await params).id));
});

/** Update any subset of fields, e.g. { isPublished: true } or the whole editor form. */
export const PATCH = adminRoute<Context>(async (request, { params }) => {
  const project = await updateProject((await params).id, await readJson(request, z.record(z.string(), z.unknown())));
  return ok(project, "Project saved.");
});

export const DELETE = adminRoute<Context>(async (_request, { params }) => {
  await deleteProject((await params).id);
  return ok(null, "Project deleted.");
});
