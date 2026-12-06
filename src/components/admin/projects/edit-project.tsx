"use client";

import { FileQuestion } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";

import { ApiClientError } from "../api";
import { ButtonLink } from "../button-link";
import { EmptyState, ErrorState } from "../feedback";
import { useProject } from "../hooks";
import { ProjectEditor } from "./project-editor";

/** Loads a project, then hands it to the editor. */
export function EditProject({ id }: { id: string }) {
  const query = useProject(id);

  if (query.isPending) return <EditorSkeleton />;
  if (query.isError) {
    if (query.error instanceof ApiClientError && query.error.status === 404) {
      return (
        <EmptyState
          icon={FileQuestion}
          title="This project no longer exists"
          description="It may have been deleted in another tab."
          action={<ButtonLink href="/admin/projects">Back to projects</ButtonLink>}
          className="mt-10"
        />
      );
    }
    return <ErrorState message={query.error.message} onRetry={() => query.refetch()} />;
  }
  // The editor resets itself to what the server stored after each save.
  return <ProjectEditor key={query.data.id} project={query.data} />;
}

export function EditorSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading the project">
      <div className="mb-8 flex items-center gap-3 border-b border-ink/10 pb-4">
        <Skeleton className="size-10 bg-ink/6" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3 w-20 bg-ink/6" />
          <Skeleton className="h-5 w-56 bg-ink/8" />
        </div>
        <Skeleton className="h-10 w-20 bg-ink/8" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-56 rounded-lg bg-ink/5" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-lg bg-ink/5" />
      </div>
    </div>
  );
}
