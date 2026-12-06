import { ArrowRight, FolderPlus, Images, Plus, Sparkles, UserRound, UserRoundPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ButtonLink } from "@/components/admin/button-link";
import { EmptyState, RowsSkeleton, StatusBadge } from "@/components/admin/feedback";
import { timeAgo } from "@/components/admin/format";
import { PageHeader, Section } from "@/components/admin/page-header";
import { Welcome } from "@/components/admin/session-context";
import { Thumb } from "@/components/admin/thumb";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdminPage } from "@/lib/server/auth";
import { getOverview } from "@/lib/server/services/overview";

export const metadata: Metadata = { title: "Overview" };

/** The header shows at once; the counts and recent activity stream in from the database. */
export default function OverviewPage() {
  return (
    <>
      <PageHeader
        title="Overview"
        description={<Welcome suffix="Here is where the portfolio stands." />}
        actions={
          <ButtonLink href="/admin/projects/new">
            <Plus aria-hidden />
            New project
          </ButtonLink>
        }
      />
      <Suspense fallback={<OverviewSkeleton />}>
        <OverviewData />
      </Suspense>
    </>
  );
}

function OverviewSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading the overview">
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-ink/10 bg-ink/10 sm:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="bg-sheet px-5 py-5 last:col-span-2 sm:last:col-span-1 md:px-6">
            <Skeleton className="h-3 w-16 bg-ink/6" />
            <Skeleton className="mt-4 h-7 w-10 bg-ink/8" />
          </div>
        ))}
      </div>
      <div className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <RowsSkeleton rows={5} />
        <Skeleton className="h-80 rounded-lg bg-ink/5" />
      </div>
    </div>
  );
}

async function OverviewData() {
  await requireAdminPage();
  const { counts, recentProjects, recentUpdates } = await getOverview();

  const stats = [
    { label: "Projects", value: counts.projects, href: "/admin/projects" },
    { label: "Published", value: counts.published, href: "/admin/projects?status=published" },
    { label: "Drafts", value: counts.drafts, href: "/admin/projects?status=draft" },
    { label: "Clients", value: counts.clients, href: "/admin/clients" },
    { label: "Selected work", value: counts.selected, hint: `of ${counts.selectedLimit}`, href: "/admin/selected-work" },
  ];

  const actions = [
    { label: "New project", text: "Add work with its images and details.", href: "/admin/projects/new", icon: FolderPlus },
    { label: "Add a client", text: "Upload a logo and link their projects.", href: "/admin/clients?new=1", icon: UserRoundPlus },
    { label: "Arrange selected work", text: "Choose and order the homepage projects.", href: "/admin/selected-work", icon: Sparkles },
    { label: "Upload images", text: "Add files to the media library.", href: "/admin/media", icon: Images },
    { label: "Contact details", text: "Email, phone and social profiles.", href: "/admin/settings", icon: UserRound },
  ];

  return (
    <>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-ink/10 bg-ink/10 sm:grid-cols-3 xl:grid-cols-5">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="group bg-sheet px-5 py-5 transition-colors last:col-span-2 hover:bg-paper/60 sm:last:col-span-1 md:px-6"
          >
            <dt className="label text-graphite">{stat.label}</dt>
            <dd className="mt-3 flex items-baseline gap-1.5">
              <span className="font-wide text-[2rem] leading-none font-bold tracking-[-0.03em] tabular">{stat.value}</span>
              {stat.hint && <span className="text-[0.875rem] text-graphite">{stat.hint}</span>}
            </dd>
          </Link>
        ))}
      </dl>

      <div className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <Section
          title="Recent projects"
          description="The latest edits, newest first."
          actions={
            <Link href="/admin/projects" className="inline-flex min-h-9 items-center gap-1.5 text-[0.875rem] font-medium hover:text-signal-deep">
              All projects <ArrowRight className="size-4" aria-hidden />
            </Link>
          }
          className="[&>div:last-child]:px-0 [&>div:last-child]:py-0"
        >
          {recentProjects.length === 0 ? (
            <EmptyState
              className="m-5 border-0"
              icon={FolderPlus}
              title="No projects yet"
              description="Create the first project, or run the content migration to import the existing portfolio."
            />
          ) : (
            <ul className="divide-y divide-ink/8">
              {recentProjects.map((project) => (
                <li key={project.id}>
                  <Link
                    href={`/admin/projects/${project.id}/edit`}
                    className="flex items-center gap-4 px-5 py-3 transition-colors hover:bg-paper/60 md:px-6"
                  >
                    <Thumb src={project.coverImage?.url} size={48} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{project.title}</p>
                      <p className="truncate text-[0.8125rem] text-graphite">
                        {[project.category?.name, project.projectType].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <div className="hidden flex-col items-end gap-1 sm:flex">
                      <StatusBadge tone={project.isPublished ? "live" : "draft"}>
                        {project.isPublished ? "Published" : "Draft"}
                      </StatusBadge>
                      <span className="text-[0.75rem] text-graphite">{timeAgo(project.updatedAt)}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <div className="space-y-6">
          <Section title="Quick actions" className="[&>div:last-child]:p-2">
            <ul>
              {actions.map((action) => (
                <li key={action.href}>
                  <Link
                    href={action.href}
                    className="group flex items-center gap-3.5 rounded-md px-3 py-2.5 transition-colors hover:bg-paper/70"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-md border border-ink/10 bg-paper/60">
                      <action.icon className="size-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[0.9375rem] font-medium">{action.label}</span>
                      <span className="block truncate text-[0.8125rem] text-graphite">{action.text}</span>
                    </span>
                    <ArrowRight
                      className="size-4 text-graphite transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
                      aria-hidden
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Recent updates">
            {recentUpdates.length === 0 ? (
              <p className="text-[0.9375rem] text-graphite">Nothing has changed yet.</p>
            ) : (
              <ol className="space-y-3.5">
                {recentUpdates.map((update) => (
                  <li key={`${update.kind}-${update.id}-${update.updatedAt}`} className="flex items-baseline justify-between gap-4">
                    <span className="min-w-0">
                      <span className="block truncate text-[0.9375rem]">{update.label}</span>
                      <span className="block text-[0.8125rem] text-graphite">{update.detail}</span>
                    </span>
                    <time dateTime={update.updatedAt} className="shrink-0 text-[0.8125rem] text-graphite tabular">
                      {timeAgo(update.updatedAt)}
                    </time>
                  </li>
                ))}
              </ol>
            )}
          </Section>
        </div>
      </div>
    </>
  );
}
