import { z } from "zod";

import { adminRoute, ok, readJson } from "@/lib/server/api";
import { updateAccount } from "@/lib/server/services/account";

/** The signed-in admin's own account. */
export const GET = adminRoute(async (_request, _context, admin) => ok(admin));

/** Change name, email or password. Email and password changes need the current password. */
export const PATCH = adminRoute(async (request, _context, admin) => {
  const updated = await updateAccount(admin, await readJson(request, z.record(z.string(), z.unknown())));
  return ok(updated, "Account saved.");
});
