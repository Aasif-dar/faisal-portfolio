import { z } from "zod";

import { adminRoute, ok, publicRoute, readJson } from "@/lib/server/api";
import { getCurrentAdmin } from "@/lib/server/auth";
import { publicSettings } from "@/lib/server/services/public";
import { getSettings, updateSettings } from "@/lib/server/services/settings";

/** Site settings: everything for admins, the public profile for everyone else. */
export const GET = publicRoute(async () => {
  const settings = await getSettings();
  return ok((await getCurrentAdmin()) ? settings : publicSettings(settings));
});

/** Update any subset of the settings. */
export const PATCH = adminRoute(async (request) => {
  const settings = await updateSettings(await readJson(request, z.record(z.string(), z.unknown())));
  return ok(settings, "Settings saved.");
});
