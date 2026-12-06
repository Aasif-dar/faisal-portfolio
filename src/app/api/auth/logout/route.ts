import { ok, openRoute } from "@/lib/server/api";
import { endSession } from "@/lib/server/auth";

export const POST = openRoute(async () => {
  await endSession();
  return ok(null, "Signed out.");
});
