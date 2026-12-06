import { z } from "zod";

import { adminRoute, ok, readJson } from "@/lib/server/api";
import { deleteCategory, getCategory, updateCategory } from "@/lib/server/services/categories";

type Context = RouteContext<"/api/categories/[id]">;

export const GET = adminRoute<Context>(async (_request, { params }) => {
  return ok(await getCategory((await params).id));
});

export const PATCH = adminRoute<Context>(async (request, { params }) => {
  const category = await updateCategory((await params).id, await readJson(request, z.record(z.string(), z.unknown())));
  return ok(category, "Category saved.");
});

export const DELETE = adminRoute<Context>(async (_request, { params }) => {
  await deleteCategory((await params).id);
  return ok(null, "Category deleted.");
});
