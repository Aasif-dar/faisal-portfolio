"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import type { ProjectListItem } from "@/lib/admin-types";

import { api, refreshContent } from "../api";
import { ErrorState, RowsSkeleton, StatusBadge } from "../feedback";
import { useAllProjects } from "../hooks";
import { PageHeader } from "../page-header";
import { ReorderList } from "../reorder-list";
import { Thumb } from "../thumb";

/** The order of the full list of work, as /work shows it. */
export function ProjectReorder({ onDone }: { onDone: () => void }) {
  const queryClient = useQueryClient();
  const query = useAllProjects();
  const [order, setOrder] = useState<ProjectListItem[] | null>(null);
  const items = order ?? query.data ?? [];
  const changed = order !== null && order.some((p, i) => p.id !== query.data?.[i]?.id);

  const save = useMutation({
    mutationFn: () => api.patch("/api/projects", { order: items.map((p) => p.id) }),
    onSuccess: async ({ message }) => {
      toast.success(message);
      await refreshContent(queryClient);
      onDone();
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <>
      <PageHeader
        eyebrow="Projects"
        title="Reorder projects"
        description="Drag a project by its handle, or use the arrows. This is the order of the work page; selected work on the homepage has its own order."
        actions={
          <>
            <Button variant="outline" onClick={onDone} disabled={save.isPending}>
              Cancel
            </Button>
            <Button onClick={() => save.mutate()} disabled={!changed || save.isPending}>
              {save.isPending && <Loader2 className="animate-spin" aria-hidden />}
              Save order
            </Button>
          </>
        }
      />

      {query.isPending ? (
        <RowsSkeleton rows={8} />
      ) : query.isError ? (
        <ErrorState message={query.error.message} onRetry={() => query.refetch()} />
      ) : (
        <div className="overflow-hidden rounded-lg border border-ink/10 bg-sheet">
          <ReorderList
            items={items}
            getId={(p) => p.id}
            label={(p) => p.title}
            onChange={setOrder}
            renderItem={(project) => (
              <div className="flex min-w-0 items-center gap-3">
                <Thumb src={project.coverImage?.url} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{project.title}</span>
                  <span className="block truncate text-[0.8125rem] text-graphite">{project.category?.name}</span>
                </span>
                <span className="hidden sm:block">
                  <StatusBadge tone={project.isPublished ? "live" : "draft"}>{project.isPublished ? "Published" : "Draft"}</StatusBadge>
                </span>
              </div>
            )}
          />
        </div>
      )}
    </>
  );
}
