"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  ExternalLink,
  FolderPlus,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Undo2,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { ProjectDTO, ProjectListItem } from "@/lib/admin-types";
import { cn } from "@/lib/utils";

import { api, ApiClientError, refreshContent } from "../api";
import { ButtonLink } from "../button-link";
import { ConfirmDialog } from "../confirm-dialog";
import { EmptyState, ErrorState, RowsSkeleton, StatusBadge } from "../feedback";
import { timeAgo } from "../format";
import { type ProjectListParams, useCategories, useDebounced, useProjects } from "../hooks";
import { PageHeader } from "../page-header";
import { Thumb } from "../thumb";
import { ProjectReorder } from "./project-reorder";

const PAGE_SIZE = 20;
const STATUSES = [
  { value: "all", label: "All" },
  { value: "published", label: "Published" },
  { value: "draft", label: "Drafts" },
] as const;
const SORTS = [
  { value: "order", label: "Display order" },
  { value: "updated", label: "Recently updated" },
  { value: "title", label: "Title A–Z" },
  { value: "year", label: "Year" },
] as const;

export function ProjectsScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const queryClient = useQueryClient();
  const [reordering, setReordering] = useState(false);
  const [toDelete, setToDelete] = useState<ProjectListItem | null>(null);

  const status = (params.get("status") as ProjectListParams["status"]) ?? "all";
  const sort = (params.get("sort") as ProjectListParams["sort"]) ?? "order";
  const category = params.get("category") ?? "";
  const page = Number(params.get("page") ?? 1) || 1;
  const [search, setSearch] = useState(params.get("q") ?? "");
  const q = useDebounced(search.trim());

  const query = useProjects({ page, pageSize: PAGE_SIZE, q: q || undefined, status, category: category || undefined, sort });
  const categories = useCategories();

  /**
   * Filters live in the URL. The list loads its data in the browser, so the URL is updated with
   * the History API (Next.js keeps useSearchParams in step) rather than a router navigation: it
   * applies at once, and quick successive changes each build on the latest URL.
   */
  function setParam(updates: Record<string, string | null>) {
    const next = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "" || (key === "status" && value === "all") || (key === "sort" && value === "order")) next.delete(key);
      else next.set(key, value);
    }
    if (!("page" in updates)) next.delete("page");
    window.history.replaceState(null, "", `${pathname}${next.size ? `?${next}` : ""}`);
  }

  // Put the settled search text in the URL when the user changes it. An effect, not render code:
  // the router keeps this screen rendered while hidden, and must not navigate from there.
  const lastQ = useRef(q);
  const syncSearch = useEffectEvent((value: string) => {
    if ((new URLSearchParams(window.location.search).get("q") ?? "") !== value) setParam({ q: value });
  });
  useEffect(() => {
    if (q === lastQ.current) return;
    lastQ.current = q;
    syncSearch(q);
  }, [q]);

  const update = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<ProjectDTO> }) => api.patch<ProjectDTO>(`/api/projects/${id}`, patch),
    onSuccess: ({ message }) => {
      toast.success(message);
      refreshContent(queryClient);
    },
    onError: (error, { id }) =>
      toast.error(error.message, {
        action:
          error instanceof ApiClientError && error.status === 422
            ? { label: "Open editor", onClick: () => router.push(`/admin/projects/${id}/edit`) }
            : undefined,
      }),
  });

  async function remove(project: ProjectListItem) {
    try {
      const { message } = await api.delete(`/api/projects/${project.id}`);
      toast.success(message);
      refreshContent(queryClient);
    } catch (error) {
      toast.error((error as Error).message);
      throw error;
    }
  }

  const data = query.data;
  const filtered = Boolean(q || category || status !== "all");

  if (reordering) return <ProjectReorder onDone={() => setReordering(false)} />;

  return (
    <>
      <PageHeader
        title="Projects"
        description={data ? `${data.total} ${filtered ? "matching" : "in total"} · published projects appear on the site.` : "Every project in the portfolio."}
        actions={
          <>
            <Button variant="outline" onClick={() => setReordering(true)}>
              <ArrowUpDown aria-hidden />
              Reorder
            </Button>
            <ButtonLink href="/admin/projects/new">
              <Plus aria-hidden />
              New project
            </ButtonLink>
          </>
        }
      />

      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center">
        <label className="relative min-w-0 flex-1 md:max-w-xs">
          <span className="sr-only">Search projects</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-graphite" aria-hidden />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by title or type" className="pl-9" />
        </label>

        <div role="radiogroup" aria-label="Status" className="flex h-10 shrink-0 rounded-lg border border-ink/12 bg-sheet p-1">
          {STATUSES.map((s) => (
            <button
              key={s.value}
              type="button"
              role="radio"
              aria-checked={status === s.value}
              onClick={() => setParam({ status: s.value })}
              className={cn(
                "flex-1 rounded-md px-3.5 text-[0.875rem] transition-colors",
                status === s.value ? "bg-ink text-paper" : "text-graphite hover:text-ink",
              )}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="flex gap-3 md:ml-auto">
          <Select value={category || "all"} onValueChange={(v) => setParam({ category: v === "all" ? null : (v as string) })}>
            <SelectTrigger className="min-w-0 flex-1 md:w-48" aria-label="Category">
              <SelectValue>
                {(v: string) => (v === "all" ? "All categories" : (categories.data?.find((c) => c.id === v)?.name ?? "Category"))}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {categories.data?.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={(v) => setParam({ sort: v as string })}>
            <SelectTrigger className="min-w-0 flex-1 md:w-44" aria-label="Sort">
              <SelectValue>{(v: string) => SORTS.find((s) => s.value === v)?.label}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {SORTS.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {query.isPending ? (
        <RowsSkeleton />
      ) : query.isError ? (
        <ErrorState message={query.error.message} onRetry={() => query.refetch()} />
      ) : data!.items.length === 0 ? (
        filtered ? (
          <EmptyState
            icon={Search}
            title="No projects match"
            description="Try another search or clear the filters."
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setSearch("");
                  lastQ.current = "";
                  window.history.replaceState(null, "", pathname);
                }}
              >
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={FolderPlus}
            title="No projects yet"
            description="Add the first project with its images, client and category."
            action={<ButtonLink href="/admin/projects/new">New project</ButtonLink>}
          />
        )
      ) : (
        <div className={cn("overflow-hidden rounded-lg border border-ink/10 bg-sheet transition-opacity", query.isFetching && "opacity-70")}>
          <div className="hidden grid-cols-[minmax(0,1fr)_10rem_9.5rem_7.5rem_3rem] gap-4 border-b border-ink/8 px-4 py-2.5 md:grid">
            {["Project", "Category", "Status", "Updated", ""].map((h) => (
              <span key={h} className="label text-graphite">
                {h}
              </span>
            ))}
          </div>
          <ul className="divide-y divide-ink/8">
            {data!.items.map((project) => (
              <li
                key={project.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 md:grid-cols-[minmax(0,1fr)_10rem_9.5rem_7.5rem_3rem]"
              >
                <Link href={`/admin/projects/${project.id}/edit`} className="group flex min-w-0 items-center gap-3.5">
                  <Thumb src={project.coverImage?.url} size={52} />
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="truncate font-medium group-hover:underline group-hover:underline-offset-4">{project.title}</span>
                      {project.isFeatured && (
                        <Sparkles className="size-3.5 shrink-0 text-signal" aria-label="In selected work" />
                      )}
                    </span>
                    <span className="block truncate text-[0.8125rem] text-graphite">
                      {[project.client?.name, project.projectType, `${project.imageCount} image${project.imageCount === 1 ? "" : "s"}`]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                </Link>
                <span className="hidden truncate text-[0.875rem] text-graphite md:block">{project.category?.name ?? "—"}</span>
                <span className="col-start-1 row-start-2 pl-15.5 md:col-start-auto md:row-start-auto md:pl-0">
                  <StatusBadge tone={project.isPublished ? "live" : "draft"}>{project.isPublished ? "Published" : "Draft"}</StatusBadge>
                </span>
                <span className="hidden text-[0.8125rem] text-graphite md:block">{timeAgo(project.updatedAt)}</span>

                <div className="col-start-2 row-span-2 row-start-1 justify-self-end md:col-start-auto md:row-span-1 md:row-start-auto">
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={<Button variant="ghost" size="icon" aria-label={`Actions for ${project.title}`} />}
                    >
                      <MoreHorizontal aria-hidden />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56 bg-sheet p-1.5">
                      <DropdownMenuItem className="h-9 px-2.5" render={<Link href={`/admin/projects/${project.id}/edit`} />}>
                        <Pencil aria-hidden /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem className="h-9 px-2.5" render={<a href={`/admin/preview/${project.id}`} target="_blank" rel="noreferrer" />}>
                        <Eye aria-hidden /> Preview
                      </DropdownMenuItem>
                      {project.isPublished && (
                        <DropdownMenuItem className="h-9 px-2.5" render={<a href={`/work/${project.slug}`} target="_blank" rel="noreferrer" />}>
                          <ExternalLink aria-hidden /> View on site
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="h-9 px-2.5"
                        onClick={() => update.mutate({ id: project.id, patch: { isPublished: !project.isPublished } })}
                      >
                        {project.isPublished ? <Undo2 aria-hidden /> : <Upload aria-hidden />}
                        {project.isPublished ? "Unpublish" : "Publish"}
                      </DropdownMenuItem>
                      {project.isPublished && (
                        <DropdownMenuItem
                          className="h-9 px-2.5"
                          onClick={() => update.mutate({ id: project.id, patch: { isFeatured: !project.isFeatured } })}
                        >
                          <Sparkles aria-hidden />
                          {project.isFeatured ? "Remove from selected work" : "Add to selected work"}
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem variant="destructive" className="h-9 px-2.5" onClick={() => setToDelete(project)}>
                        <Trash2 aria-hidden /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {data && data.totalPages > 1 && (
        <nav aria-label="Pages" className="mt-5 flex items-center justify-between gap-4">
          <p className="text-[0.875rem] text-graphite tabular">
            Page {data.page} of {data.totalPages}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" disabled={data.page <= 1} onClick={() => setParam({ page: String(data.page - 1) })} aria-label="Previous page">
              <ChevronLeft aria-hidden />
            </Button>
            <Button
              variant="outline"
              size="icon"
              disabled={data.page >= data.totalPages}
              onClick={() => setParam({ page: String(data.page + 1) })}
              aria-label="Next page"
            >
              <ChevronRight aria-hidden />
            </Button>
          </div>
        </nav>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        onOpenChange={(open) => !open && setToDelete(null)}
        title={`Delete “${toDelete?.title}”?`}
        description="The project and its details are removed for good. Images it alone used are deleted from Cloudinary; its client is kept."
        confirmLabel="Delete project"
        onConfirm={() => remove(toDelete!)}
      />
    </>
  );
}
