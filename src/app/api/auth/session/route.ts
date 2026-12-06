import { ApiError, ok, openRoute } from "@/lib/server/api";
import { getCurrentAdmin } from "@/lib/server/auth";
import { databaseConfigured } from "@/lib/server/env";

export const GET = openRoute(async () => {
  const admin = databaseConfigured() ? await getCurrentAdmin() : null;
  if (!admin) throw new ApiError(401, "Not signed in.");
  return ok({ admin });
});
