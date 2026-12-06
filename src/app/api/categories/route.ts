import { z } from "zod";

import { adminRoute, ok, publicRoute, readJson } from "@/lib/server/api";
import { getCurrentAdmin } from "@/lib/server/auth";
import { createCategory, listCategories, reorderCategories } from "@/lib/server/services/categories";
import { reorderSchema } from "@/lib/validation/common";

/** Categories. Everyone else sees active ones, without internal fields. */
export const GET = publicRoute(async () => {
  if (await getCurrentAdmin()) return ok(await listCategories());
  const categories = await listCategories({ activeOnly: true });
  return ok(categories.map(({ name, slug, description }) => ({ name, slug, description: description || null })));
});

export const POST = adminRoute(async (request) => {
  const category = await createCategory(await readJson(request, z.unknown()));
  return ok(category, "Category added.", { status: 201 });
});

export const PATCH = adminRoute(async (request) => {
  const { order } = await readJson(request, reorderSchema);
  await reorderCategories(order);
  return ok(null, "Order saved.");
});
