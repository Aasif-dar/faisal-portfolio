import { ApiError, fail, ok, openRoute, readJson } from "@/lib/server/api";
import { clientIp, signIn } from "@/lib/server/auth";
import { ConfigError, databaseConfigured } from "@/lib/server/env";
import { loginSchema } from "@/lib/validation/auth";

export const POST = openRoute(async (request) => {
  if (!databaseConfigured()) throw new ConfigError("MONGODB_URI is not set.");
  const { email, password } = await readJson(request, loginSchema);

  const result = await signIn(email, password, clientIp(request.headers));
  if (result.ok) return ok({ admin: result.admin }, "Signed in.");

  if (result.reason === "locked") {
    const minutes = Math.ceil(result.retryAfterSeconds / 60);
    return fail(429, `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`, undefined, {
      "Retry-After": String(result.retryAfterSeconds),
    });
  }
  throw new ApiError(401, "Incorrect email or password.");
});
