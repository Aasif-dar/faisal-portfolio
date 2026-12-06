import { adminRoute, ok, readJson } from "@/lib/server/api";
import { deleteMedia, getMedia, updateMediaAlt } from "@/lib/server/services/media";
import { mediaPatchSchema } from "@/lib/validation/media";

type Context = RouteContext<"/api/media/[id]">;

export const GET = adminRoute<Context>(async (_request, { params }) => {
  return ok(await getMedia((await params).id));
});

export const PATCH = adminRoute<Context>(async (request, { params }) => {
  const { alt } = await readJson(request, mediaPatchSchema);
  return ok(await updateMediaAlt((await params).id, alt), "Alt text saved.");
});

/** Refused while a project, client or the settings still use the image. */
export const DELETE = adminRoute<Context>(async (_request, { params }) => {
  await deleteMedia((await params).id);
  return ok(null, "Image deleted.");
});
