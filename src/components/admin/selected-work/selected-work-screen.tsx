"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, FolderOpen, Loader2, Minus, Plus, Search, X } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import type { SelectedWorkDTO, SelectedWorkItem } from "@/lib/admin-types";
import { cn } from "@/lib/utils";

import { api, queryKeys, refreshContent } from "../api";
import { ButtonLink } from "../button-link";
import { EmptyState, ErrorState, RowsSkeleton } from "../feedback";
import { useSelectedWork, useUnsavedChangesWarning } from "../hooks";
import { PageHeader, SaveBar, Section } from "../page-header";
import { ReorderList } from "../reorder-list";
import { Thumb } from "../thumb";
import { HomepagePreview } from "./homepage-preview";

/** The schema's bounds for how many projects the homepage shows. */
const MIN_LIMIT = 1;
const MAX_LIMIT = 12;

type Draft = { ids: string[]; limit: number };

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** "Healthcare · 6 pieces": only the facts the project has. */
function describe(project: SelectedWorkItem) {
  return [project.category?.name, plural(project.pieces.length, "piece")].filter(Boolean).join(" · ");
}

/**
 * Choose which published projects the homepage shows and in what order,
 * with a preview of the arrangement. Nothing is saved until "Save selection".
 */
export function SelectedWorkScreen() {
  const query = useSelectedWork();

  if (query.isPending) return <ScreenSkeleton />;
  if (query.isError) {
    return (
      <>
        <Header />
        <ErrorState message={query.error.message} onRetry={() => query.refetch()} />
      </>
    );
  }
  return <Editor data={query.data} />;
}

function Header() {
  return (
    <PageHeader
      title="Selected work"
      description="The projects on the homepage, in this order. Only published projects can be chosen."
      actions={
        <ButtonLink href="/#work" target="_blank" rel="noopener" variant="outline">
          View homepage
          <ArrowUpRight aria-hidden />
        </ButtonLink>
      }
    />
  );
}

function Editor({ data }: { data: SelectedWorkDTO }) {
  const queryClient = useQueryClient();
  // Unsaved edits; null follows the saved selection.
  const [draft, setDraft] = useState<Draft | null>(null);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const previewId = useId();

  const byId = new Map([...data.selected, ...data.available].map((p) => [p.id, p]));
  const savedIds = data.selected.map((p) => p.id);
  const limit = draft?.limit ?? data.limit;
  // Projects unpublished or deleted elsewhere since the draft began drop out here.
  const chosen = (draft?.ids ?? savedIds).map((id) => byId.get(id)).filter((p) => p !== undefined);
  const chosenIds = new Set(chosen.map((p) => p.id));
  const available = [...byId.values()].filter((p) => !chosenIds.has(p.id)).sort((a, b) => a.displayOrder - b.displayOrder);

  const dirty = limit !== data.limit || chosen.map((p) => p.id).join() !== savedIds.join();
  const over = chosen.length - limit;
  const full = chosen.length >= limit;
  useUnsavedChangesWarning(dirty);

  const update = (next: Partial<Draft>) => setDraft({ ids: chosen.map((p) => p.id), limit, ...next });
  const add = (project: SelectedWorkItem) => !full && update({ ids: [...chosen.map((p) => p.id), project.id] });
  const remove = (project: SelectedWorkItem) => update({ ids: chosen.filter((p) => p.id !== project.id).map((p) => p.id) });

  async function save() {
    setSaving(true);
    try {
      const { data: saved, message } = await api.patch<SelectedWorkDTO>("/api/selected-work", {
        projectIds: chosen.map((p) => p.id),
        limit,
      });
      queryClient.setQueryData(queryKeys.selectedWork, saved);
      setDraft(null);
      toast.success(message);
      refreshContent(queryClient);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const term = search.trim().toLowerCase();
  const matches = term
    ? available.filter((p) => [p.title, p.category?.name, p.client?.name].some((s) => s?.toLowerCase().includes(term)))
    : available;

  if (byId.size === 0) {
    return (
      <>
        <Header />
        <EmptyState
          icon={FolderOpen}
          title="No published projects yet"
          description="Selected work is chosen from published projects. Publish one and it appears here."
          action={<ButtonLink href="/admin/projects">Go to projects</ButtonLink>}
        />
      </>
    );
  }

  return (
    <>
      <Header />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2 xl:gap-8">
        <Section
          title="On the homepage"
          description={`${chosen.length} of ${limit} chosen. Drag to reorder, or use the arrows.`}
          actions={<LimitStepper value={limit} onChange={(value) => update({ limit: value })} />}
          className="lg:col-start-1 lg:row-start-1"
          bodyClassName="p-0 md:p-0"
        >
          {over > 0 && (
            <p role="alert" className="border-b border-signal/25 bg-[#fff6f3] px-5 py-3 text-[0.875rem] text-signal-deep md:px-6">
              {plural(chosen.length, "project")} {chosen.length === 1 ? "is" : "are"} chosen but the homepage shows {limit}. Remove{" "}
              {over}, or raise the limit.
            </p>
          )}
          {chosen.length ? (
            <ReorderList
              items={chosen}
              getId={(p) => p.id}
              label={(p) => p.title}
              onChange={(items) => update({ ids: items.map((p) => p.id) })}
              renderItem={(project, index) => (
                <div className={cn("flex min-w-0 items-center gap-3", index >= limit && "opacity-60")}>
                  <Thumb src={project.coverImage?.url} size={44} fit="contain" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{project.title}</p>
                    <p className="truncate text-[0.8125rem] text-graphite">
                      {index >= limit ? "Over the limit: not shown" : describe(project)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => remove(project)}
                    aria-label={`Remove ${project.title} from selected work`}
                    title="Remove"
                  >
                    <X aria-hidden />
                  </Button>
                </div>
              )}
            />
          ) : (
            <p className="px-5 py-10 text-center text-[0.9375rem] text-graphite md:px-6">
              Nothing chosen yet. Add projects from published work below.
            </p>
          )}
        </Section>

        <aside aria-labelledby="preview-title" className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div className="rounded-lg border border-ink/10 bg-sheet">
            <div
              className={cn(
                "flex items-center justify-between gap-x-4 px-5 py-3 md:px-6 lg:border-b lg:border-ink/8 lg:py-4",
                previewOpen && "border-b border-ink/8",
              )}
            >
              <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-0.5">
                <h2 id="preview-title" className="text-[1rem] font-semibold tracking-[-0.01em]">
                  Preview
                </h2>
                <p className="text-[0.8125rem] text-graphite">{dirty ? "Unsaved arrangement" : "As on the homepage"}</p>
              </div>
              {/* On small screens the preview is long; it opens on request. */}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0 lg:hidden"
                aria-expanded={previewOpen}
                aria-controls={previewId}
                onClick={() => setPreviewOpen((open) => !open)}
              >
                {previewOpen ? "Hide" : "Show"}
              </Button>
            </div>
            <div id={previewId} className={cn("p-3 md:p-4 lg:block", !previewOpen && "hidden")}>
              <HomepagePreview projects={chosen.slice(0, limit)} total={byId.size} />
              <p className="mt-3 px-1 text-[0.8125rem] text-graphite">
                The homepage section as it looks at this screen&rsquo;s width, scaled to fit.
              </p>
            </div>
          </div>
        </aside>

        <Section
          title="Published work"
          description={
            <>
              Drafts can&rsquo;t be chosen.{" "}
              <Link href="/admin/projects" className="text-ink underline underline-offset-4">
                Publish a project
              </Link>{" "}
              to add it here.
            </>
          }
          className="lg:col-start-1 lg:row-start-2"
          bodyClassName="p-0 md:p-0"
        >
          <div className="border-b border-ink/8 px-4 py-3 md:px-5">
            <label className="relative block">
              <span className="sr-only">Search published work</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-graphite" aria-hidden />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by title, sector or client" className="pl-9" />
            </label>
          </div>
          {full && available.length > 0 && (
            <p role="status" className="border-b border-ink/8 bg-paper/60 px-5 py-2.5 text-[0.8125rem] text-graphite md:px-6">
              The selection is full. Remove a project or raise the limit to add another.
            </p>
          )}
          {matches.length ? (
            <ul className="divide-y divide-ink/8">
              {matches.map((project) => (
                <li key={project.id} className="flex items-center gap-3 px-4 py-2.5 md:px-5">
                  <Thumb src={project.coverImage?.url} size={40} fit="contain" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{project.title}</p>
                    <p className="truncate text-[0.8125rem] text-graphite">{describe(project)}</p>
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={() => add(project)} disabled={full} aria-label={`Add ${project.title}`}>
                    <Plus aria-hidden />
                    Add
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-10 text-center text-[0.9375rem] text-graphite md:px-6">
              {available.length ? `No published work matches “${search.trim()}”.` : "Every published project is already chosen."}
            </p>
          )}
        </Section>
      </div>

      {dirty && (
        <SaveBar status={over > 0 ? `Remove ${over} or raise the limit to save.` : "Unsaved changes"}>
          <Button type="button" variant="outline" onClick={() => setDraft(null)} disabled={saving}>
            Discard
          </Button>
          <Button type="button" onClick={save} disabled={saving || over > 0}>
            {saving && <Loader2 className="animate-spin" aria-hidden />}
            Save selection
          </Button>
        </SaveBar>
      )}
    </>
  );
}

/** How many projects the homepage shows: a small stepper, 1 to 12. */
function LimitStepper({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="flex items-center gap-2.5">
      <span id={id} className="text-[0.875rem] text-graphite">
        Show up to
      </span>
      <div className="flex h-9 items-center rounded-lg border border-ink/12 bg-paper">
        <Button type="button" variant="ghost" size="icon-sm" onClick={() => onChange(value - 1)} disabled={value <= MIN_LIMIT} aria-label="Show fewer projects">
          <Minus aria-hidden />
        </Button>
        <output aria-live="polite" className="w-7 text-center text-[0.9375rem] font-medium tabular">
          {value}
        </output>
        <Button type="button" variant="ghost" size="icon-sm" onClick={() => onChange(value + 1)} disabled={value >= MAX_LIMIT} aria-label="Show more projects">
          <Plus aria-hidden />
        </Button>
      </div>
    </div>
  );
}

function ScreenSkeleton() {
  return (
    <>
      <Header />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:gap-8">
        <RowsSkeleton rows={6} />
        <Skeleton className="aspect-4/5 rounded-lg bg-ink/5" />
      </div>
    </>
  );
}
