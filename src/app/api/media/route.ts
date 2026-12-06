import { z } from "zod";

import { adminRoute, ok, readJson, readQuery } from "@/lib/server/api";
import { listMedia, registerUpload } from "@/lib/server/services/media";
import { mediaListQuerySchema, registerUploadSchema } from "@/lib/validation/media";

export const GET = adminRoute(async (request) => {
  return ok(await listMedia(readQuery(request, mediaListQuerySchema)));
});

/** Record a finished Cloudinary upload. The response signature is verified before anything is stored. */
export const POST = adminRoute(async (request, _context, admin) => {
  const input = await readJson(
    request,
    registerUploadSchema.extend({ tone: z.string().regex(/^#[0-9a-f]{6}$/i).optional() }),
  );
  return ok(await registerUpload(input, admin), "Image uploaded.", { status: 201 });
});
