"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowUpDown, Eye, EyeOff, Loader2, MoreHorizontal, Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { CategoryDTO } from "@/lib/admin-types";

import { api, refreshContent } from "../api";
import { ConfirmDialog } from "../confirm-dialog";
import { EmptyState, ErrorState, RowsSkeleton, StatusBadge } from "../feedback";
import { useCategories } from "../hooks";
import { Section } from "../page-header";
import { CategoryDialog } from "../projects/category-dialog";
import { ReorderList } from "../reorder-list";

const projectsLabel = (n: number) => (n === 0 ? "No projects" : `${n} project${n === 1 ? "" : "s"}`);

type Editing = { mode: "new" } | { mode: "edit"; category: CategoryDTO } | null;

/**
 * The categories that group the work: add, rename, hide, reorder and delete.
 * Each change saves on its own, apart from the Settings form.
 */
export function CategoriesManager({ id }: { id?: string }) {
  const queryClient = useQueryClient();
  const categories = useCategories();
  const [editing, setEditing] = useState<Editing>(null);
  const [reordering, setReordering] = useState(false);
  const [toDelete, setToDelete] = useState<CategoryDTO | null>(null);
  const list = categories.data ?? [];

  const toggle = useMutation({
    mutationFn: (category: CategoryDTO) => api.patch<CategoryDTO>(`/api/categories/${category.id}`, { isActive: !category.isActive }),
    onSuccess: ({ data }) => {
      toast.success(data.isActive ? `“${data.name}” is shown on the site.` : `“${data.name}” is hidden from the site.`);
      refreshContent(queryClient);
    },
    onError: (error) => toast.error(error.message),
  });

  async function remove() {
    if (!toDelete) return;
    try {
      const { message } = await api.delete(`/api/categories/${toDelete.id}`);
      toast.success(message);
      refreshContent(queryClient);
    } catch (error) {
      toast.error((error as Error).message);
      throw error;
    }
  }

  return (
    <Section
      id={id}
      title="Categories"
      description="Group the work on the Work page, in this order. Changes here save straight away."
      bodyClassName="p-0 md:p-0"
      actions={
        !reordering &&
        list.length > 0 && (
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setReordering(true)} disabled={list.length < 2}>
              <ArrowUpDown aria-hidden />
              Reorder
            </Button>
            <Button type="button" size="sm" onClick={() => setEditing({ mode: "new" })}>
              <Plus aria-hidden />
              Add category
            </Button>
          </div>
        )
      }
    >
      {categories.isPending ? (
        <RowsSkeleton rows={4} className="rounded-none border-0" />
      ) : categories.isError ? (
        <div className="p-5 md:p-6">
          <ErrorState message={categories.error.message} onRetry={() => categories.refetch()} />
        </div>
      ) : list.length === 0 ? (
        <EmptyState
          icon={Tags}
          title="No categories yet"
          description="Every project needs a category. Add the first, for example a sector such as Healthcare."
          action={
            <Button type="button" onClick={() => setEditing({ mode: "new" })}>
              <Plus aria-hidden />
              Add category
            </Button>
          }
          className="m-5 md:m-6"
        />
      ) : reordering ? (
        <CategoryReorder categories={list} onDone={() => setReordering(false)} />
      ) : (
        <ul className="divide-y divide-ink/8">
          {list.map((category) => (
            <li key={category.id} className="flex items-center gap-3 px-5 py-3 md:px-6">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span className="font-medium">{category.name}</span>
                  {!category.isActive && <StatusBadge tone="muted">Hidden</StatusBadge>}
                </p>
                <p className="mt-0.5 truncate text-[0.8125rem] text-graphite">
                  {category.slug} · {projectsLabel(category.projectCount)}
                </p>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button type="button" variant="ghost" size="icon-sm" aria-label={`Actions for ${category.name}`} />}>
                  <MoreHorizontal aria-hidden />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60 bg-sheet p-1.5">
                  <DropdownMenuItem className="h-9 px-2.5" onClick={() => setEditing({ mode: "edit", category })}>
                    <Pencil aria-hidden /> Rename
                  </DropdownMenuItem>
                  <DropdownMenuItem className="h-9 px-2.5" onClick={() => toggle.mutate(category)}>
                    {category.isActive ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
                    {category.isActive ? "Hide from site" : "Show on site"}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    className="h-auto min-h-9 px-2.5 py-1.5"
                    disabled={category.projectCount > 0}
                    onClick={() => setToDelete(category)}
                  >
                    <Trash2 aria-hidden />
                    <span>
                      Delete
                      {category.projectCount > 0 && (
                        <span className="block text-[0.75rem] text-graphite">Move its {projectsLabel(category.projectCount).toLowerCase()} first</span>
                      )}
                    </span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          ))}
        </ul>
      )}

      {!reordering && list.some((c) => !c.isActive) && (
        <p className="border-t border-ink/8 px-5 py-3 text-[0.8125rem] text-graphite md:px-6">
          Hidden categories leave the Work page’s filters. Their projects stay published, without a category label.
        </p>
      )}

      <CategoryDialog
        key={editing?.mode === "edit" ? editing.category.id : "new"}
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        category={editing?.mode === "edit" ? editing.category : undefined}
      />

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(open) => !open && setToDelete(null)}
        title={`Delete “${toDelete?.name ?? ""}”?`}
        description="No project uses it, so nothing else changes."
        confirmLabel="Delete category"
        onConfirm={remove}
      />
    </Section>
  );
}

function CategoryReorder({ categories, onDone }: { categories: CategoryDTO[]; onDone: () => void }) {
  const queryClient = useQueryClient();
  const [order, setOrder] = useState(categories);
  const changed = order.map((c) => c.id).join() !== categories.map((c) => c.id).join();

  const save = useMutation({
    mutationFn: () => api.patch("/api/categories", { order: order.map((c) => c.id) }),
    onSuccess: async ({ message }) => {
      toast.success(message);
      await refreshContent(queryClient);
      onDone();
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <>
      <p className="border-b border-ink/8 px-5 py-3 text-[0.875rem] text-graphite md:px-6">
        Drag a category by its handle, or use the arrows. The Work page’s filters follow this order.
      </p>
      <ReorderList
        items={order}
        getId={(c) => c.id}
        label={(c) => c.name}
        onChange={setOrder}
        renderItem={(category) => (
          <div className="min-w-0">
            <p className="truncate font-medium">{category.name}</p>
            <p className="truncate text-[0.8125rem] text-graphite">{projectsLabel(category.projectCount)}</p>
          </div>
        )}
      />
      <div className="flex justify-end gap-2 border-t border-ink/8 px-5 py-3.5 md:px-6">
        <Button type="button" variant="outline" onClick={onDone} disabled={save.isPending}>
          Cancel
        </Button>
        <Button type="button" onClick={() => save.mutate()} disabled={!changed || save.isPending}>
          {save.isPending && <Loader2 className="animate-spin" aria-hidden />}
          Save order
        </Button>
      </div>
    </>
  );
}
