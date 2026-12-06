import { z } from "zod";

import { adminRoute, ok, publicRoute, readJson } from "@/lib/server/api";
import { getCurrentAdmin } from "@/lib/server/auth";
import { publicProjectSummary } from "@/lib/server/services/public";
import { getSelectedWork, saveSelectedWork } from "@/lib/server/services/selected-work";

/** The homepage's selected work, in order. Admins also get the limit and the projects that could join. */
export const GET = publicRoute(async () => {
  const selection = await getSelectedWork();
  if (await getCurrentAdmin()) return ok(selection);
  return ok(selection.selected.slice(0, selection.limit).map(publicProjectSummary));
});

/** Replace the selection: { projectIds: [id, …] in order, limit }. */
export const PATCH = adminRoute(async (request) => {
  const selection = await saveSelectedWork(await readJson(request, z.unknown()));
  return ok(selection, "Selected work saved. The homepage is updated.");
});
