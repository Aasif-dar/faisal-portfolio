import { adminRoute, ok, readJson } from "@/lib/server/api";
import { signUpload } from "@/lib/server/cloudinary";
import { signatureRequestSchema } from "@/lib/validation/media";

/** A signature for one direct browser upload into a dashboard folder. The API secret never leaves the server. */
export const POST = adminRoute(async (request) => {
  const { folder } = await readJson(request, signatureRequestSchema);
  return ok(signUpload(folder));
});
