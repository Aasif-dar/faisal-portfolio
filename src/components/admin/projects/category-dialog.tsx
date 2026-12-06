"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { CategoryDTO } from "@/lib/admin-types";
import { type CategoryFormValues, type CategoryInput, categorySchema } from "@/lib/validation/category";

import { api, refreshContent } from "../api";
import { applyServerErrors, Field } from "../form";
import { slugify } from "../format";

/**
 * Add a category, or rename one when `category` is given. Mount it with a
 * `key` per category so the form starts from that category's values.
 */
export function CategoryDialog({
  open,
  onOpenChange,
  category,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category?: CategoryDTO;
  onCreated?: (category: CategoryDTO) => void;
}) {
  const queryClient = useQueryClient();
  const editing = Boolean(category);
  const form = useForm<CategoryFormValues, unknown, CategoryInput>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: category?.name ?? "",
      slug: category?.slug ?? "",
      description: category?.description ?? "",
      isActive: category?.isActive ?? true,
    },
  });
  const { errors, isSubmitting } = form.formState;

  async function submit(values: CategoryInput) {
    try {
      const { data, message } = category
        ? await api.patch<CategoryDTO>(`/api/categories/${category.id}`, { name: values.name, slug: values.slug })
        : await api.post<CategoryDTO>("/api/categories", values);
      toast.success(message);
      // Category names show in project lists, editors and the media library's usage.
      await refreshContent(queryClient);
      onCreated?.(data);
      form.reset(editing ? { ...values } : undefined);
      onOpenChange(false);
    } catch (error) {
      applyServerErrors(error, form.setError, (path) => (path === "name" || path === "slug" ? path : null));
      toast.error((error as Error).message);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent className="gap-0 rounded-lg bg-sheet p-0 sm:max-w-md">
        <form onSubmit={(e) => (e.stopPropagation(), form.handleSubmit(submit)(e))} noValidate>
          <DialogHeader className="gap-1 px-5 pt-5 pb-4">
            <DialogTitle className="text-[1.0625rem] font-semibold">{editing ? "Edit category" : "New category"}</DialogTitle>
            <DialogDescription className="text-[0.875rem] text-graphite">
              {editing
                ? "The name shows on the Work page’s filters and on every project in it."
                : "Categories group the work, for example by sector."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 px-5 pb-5">
            <Field label="Name" required error={errors.name?.message}>
              {(control) => (
                <Input
                  {...control}
                  {...form.register("name", {
                    onChange: (e) => {
                      if (!editing && !form.getFieldState("slug").isDirty) {
                        form.setValue("slug", slugify(e.target.value), { shouldValidate: form.formState.isSubmitted });
                      }
                    },
                  })}
                  maxLength={80}
                  autoFocus
                />
              )}
            </Field>
            <Field
              label="Slug"
              required
              error={errors.slug?.message}
              hint="A short key that identifies the category. Lowercase letters, numbers and hyphens."
            >
              {(control) => <Input {...control} {...form.register("slug")} maxLength={140} autoCapitalize="none" spellCheck={false} />}
            </Field>
          </div>
          <div className="flex justify-end gap-2 rounded-b-lg border-t border-ink/8 bg-paper/60 px-5 py-3.5">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
              {editing ? "Save category" : "Add category"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
