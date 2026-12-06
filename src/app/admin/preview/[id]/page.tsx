import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { type CSSProperties, Suspense } from "react";

import { ProjectArticle } from "@/components/portfolio/project-article";
import { Providers } from "@/components/shared/providers";
import { projectFacts, projectPieces } from "@/lib/project-view";
import { ApiError } from "@/lib/server/api";
import { requireAdminPage } from "@/lib/server/auth";
import { getProject } from "@/lib/server/services/projects";

export const metadata: Metadata = { title: "Preview" };

/**
 * The project page as visitors would see it, drafts included. Admin only:
 * the session is checked here as well as in the proxy.
 */
export default function PreviewPage({ params }: PageProps<"/admin/preview/[id]">) {
  return (
    <Suspense fallback={<div className="min-h-svh bg-paper" aria-busy="true" aria-label="Loading the preview" />}>
      <Preview params={params} />
    </Suspense>
  );
}

async function Preview({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  const project = await getProject(id).catch((error) => {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });

  const pieces = projectPieces(project);

  return (
    <div className="min-h-svh bg-paper pb-[clamp(4rem,10vw,8rem)]">
      <div className="sticky top-0 z-50 bg-ink text-paper">
        <div className="page-container flex min-h-12 flex-wrap items-center justify-between gap-x-6 gap-y-1 py-2 text-[0.875rem]">
          <p className="flex items-center gap-2.5">
            <span className="label text-ash">Preview</span>
            <span aria-hidden className={project.isPublished ? "size-1.5 rounded-full bg-live" : "size-1.5 rounded-full bg-ash"} />
            {project.isPublished ? "Published" : "Draft — not visible on the site"}
          </p>
          <div className="flex items-center gap-5">
            <Link href={`/admin/projects/${project.id}/edit`} className="underline-offset-4 hover:underline">
              Edit project
            </Link>
            {project.isPublished && (
              <a href={`/work/${project.slug}`} target="_blank" rel="noreferrer" className="underline-offset-4 hover:underline">
                View on site
              </a>
            )}
          </div>
        </div>
      </div>

      <Providers>
        <div style={{ "--header-h": "0px" } as CSSProperties}>
          {pieces.length ? (
            <ProjectArticle
              title={project.title}
              facts={projectFacts({
                categoryName: project.category?.name,
                format: project.projectType,
                pieces: pieces.length,
                client: project.client?.name,
                year: project.projectYear,
                tools: project.toolsUsed,
              })}
              summary={project.shortDescription || undefined}
              description={project.description || undefined}
              gallery={pieces}
              back={{ href: `/admin/projects/${project.id}/edit`, label: "Back to editor" }}
            />
          ) : (
            <div className="page-container pt-16">
              <h1 className="text-display-md font-medium">{project.title}</h1>
              <p className="mt-4 max-w-[48ch] text-lead text-graphite">Add a cover or gallery images to see the project page.</p>
            </div>
          )}
        </div>
      </Providers>
    </div>
  );
}
