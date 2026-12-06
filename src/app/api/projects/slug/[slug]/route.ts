import { ApiError, ok, publicRoute } from "@/lib/server/api";
import { getCurrentAdmin } from "@/lib/server/auth";
import { getProjectBySlug } from "@/lib/server/services/projects";
import { publicProject } from "@/lib/server/services/public";

type Context = RouteContext<"/api/projects/slug/[slug]">;

/** A project by slug. Published only, unless an admin is asking (for previews and slug checks). */
export const GET = publicRoute<Context>(async (_request, { params }) => {
  const { slug } = await params;
  const admin = await getCurrentAdmin();
  const project = await getProjectBySlug(slug, { includeDrafts: Boolean(admin) });
  if (!project) throw new ApiError(404, "Project not found.");
  return ok(admin ? project : publicProject(project));
});
