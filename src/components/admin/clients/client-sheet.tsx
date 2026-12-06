"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Controller, type FieldPath, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { ClientDTO } from "@/lib/admin-types";
import { type ClientFormValues, type ClientInput, clientSchema } from "@/lib/validation/client";

import { api, ApiClientError, refreshContent } from "../api";
import { ConfirmDialog } from "../confirm-dialog";
import { Field, SwitchRow } from "../form";
import { slugify } from "../format";
import { useAllProjects } from "../hooks";
import { ImageField } from "../media/image-field";
import { ProjectLinker } from "./project-linker";

function toFormValues(client?: ClientDTO): ClientFormValues {
  return {
    name: client?.name ?? "",
    slug: client?.slug ?? "",
    logo: client?.logo ?? null,
    website: client?.website ?? "",
    description: client?.description ?? "",
    associatedProjects: client?.associatedProjects.map((p) => p.id) ?? [],
    isPublished: client?.isPublished ?? true,
  };
}

/**
 * Add or edit a client in a side panel: logo, name, website, description,
 * the projects made for them, and whether the logo shows on the site.
 */
export function ClientSheet({
  open,
  onOpenChange,
  client,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The client to edit; omitted to add one. */
  client?: ClientDTO;
}) {
  const [confirmClose, setConfirmClose] = useState(false);
  // Kept in a ref the form updates as it changes, not in state: an Escape
  // pressed straight after typing must see the edit, before any re-render.
  const dirty = useRef(false);
  const setDirty = useCallback((value: boolean) => {
    dirty.current = value;
  }, []);

  function requestClose(next: boolean) {
    if (!next && dirty.current) setConfirmClose(true);
    else onOpenChange(next);
  }

  return (
    <>
      <Sheet open={open} onOpenChange={requestClose}>
        <SheetContent
          side="right"
          className="gap-0 bg-paper p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl"
          showCloseButton={false}
        >
          {open && (
            <ClientForm
              key={client?.id ?? "new"}
              client={client}
              onDirtyChange={setDirty}
              onClose={() => onOpenChange(false)}
              onCancel={() => requestClose(false)}
            />
          )}
        </SheetContent>
      </Sheet>
      <ConfirmDialog
        open={confirmClose}
        onOpenChange={setConfirmClose}
        title="Close without saving?"
        description="Your changes to this client will be lost."
        confirmLabel="Discard changes"
        onConfirm={async () => {
          setDirty(false);
          onOpenChange(false);
        }}
      />
    </>
  );
}

function ClientForm({
  client,
  onDirtyChange,
  onClose,
  onCancel,
}: {
  client?: ClientDTO;
  onDirtyChange: (dirty: boolean) => void;
  onClose: () => void;
  onCancel: () => void;
}) {
  const queryClient = useQueryClient();
  const projects = useAllProjects();
  const form = useForm<ClientFormValues, unknown, ClientInput>({
    resolver: zodResolver(clientSchema),
    defaultValues: toFormValues(client),
  });
  const { register, control, formState, setValue, setError } = form;
  const { errors, isSubmitting } = formState;
  const values = useWatch({ control });
  const [slugEdited, setSlugEdited] = useState(Boolean(client));
  const [uploading, setUploading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const onBusy = useCallback((busy: boolean) => setUploading(busy), []);

  const isDirty = formState.isDirty;

  // Report unsaved changes to the sheet, which asks before closing. The
  // subscription runs inside each change, so the sheet knows at once.
  useEffect(() => {
    const unsubscribe = form.subscribe({
      formState: { isDirty: true },
      callback: (state) => onDirtyChange(Boolean(state.isDirty)),
    });
    return () => {
      unsubscribe();
      onDirtyChange(false);
    };
  }, [form, onDirtyChange]);

  async function submit(input: ClientInput) {
    try {
      const { message } = client
        ? await api.patch<ClientDTO>(`/api/clients/${client.id}`, input)
        : await api.post<ClientDTO>("/api/clients", input);
      toast.success(message);
      onDirtyChange(false);
      refreshContent(queryClient);
      onClose();
    } catch (error) {
      if (error instanceof ApiClientError && error.errors) {
        for (const [path, text] of Object.entries(error.errors)) {
          if (path !== "_") setError(path as FieldPath<ClientFormValues>, { type: "server", message: text });
        }
      }
      toast.error((error as Error).message);
    }
  }

  async function remove() {
    if (!client) return;
    try {
      const { message } = await api.delete(`/api/clients/${client.id}`);
      toast.success(message);
      onDirtyChange(false);
      refreshContent(queryClient);
      onClose();
    } catch (error) {
      toast.error((error as Error).message);
      throw error;
    }
  }

  const linkedCount = client?.associatedProjects.length ?? 0;

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(submit, () => toast.error("Please correct the highlighted fields."))}
      className="flex h-full min-h-0 flex-col"
    >
      <div className="border-b border-ink/10 px-5 py-4 md:px-6">
        <SheetTitle className="text-[1.125rem] font-semibold tracking-[-0.01em]">{client ? `Edit ${client.name}` : "Add a client"}</SheetTitle>
        <SheetDescription className="mt-1 text-[0.875rem] text-graphite">
          {client ? "Changes appear on the site as soon as they are saved." : "Only add brands that Faisal has actually worked with."}
        </SheetDescription>
      </div>

      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5 md:px-6">
        <div>
          <p className="mb-2 text-[0.875rem] font-medium">Logo</p>
          <Controller
            control={control}
            name="logo"
            render={({ field }) => (
              <ImageField
                value={field.value ? { ...field.value, displayOrder: 0, caption: "" } : null}
                onChange={(image) =>
                  field.onChange(
                    image
                      ? {
                          url: image.url,
                          publicId: image.publicId ?? null,
                          alt: image.alt ?? "",
                          ...(image.width && { width: image.width }),
                          ...(image.height && { height: image.height }),
                        }
                      : null,
                  )
                }
                folder="clients"
                error={errors.logo?.message}
                altError={errors.logo?.alt?.message}
                altHint="Usually the brand name. Left empty, the client's name is used."
                previewClassName="aspect-[3/2] [&_img]:p-[12%] bg-sheet!"
                onBusyChange={onBusy}
              />
            )}
          />
          <p className="mt-2 text-[0.8125rem] text-graphite">A transparent PNG or SVG in its original colours works best.</p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Name" required error={errors.name?.message}>
            {(c) => (
              <Input
                {...c}
                {...register("name", {
                  onChange: (e) => {
                    if (!slugEdited) setValue("slug", slugify(e.target.value), { shouldDirty: true, shouldValidate: formState.isSubmitted });
                  },
                })}
                maxLength={120}
              />
            )}
          </Field>
          <Field label="Slug" required error={errors.slug?.message}>
            {(c) => <Input {...c} {...register("slug", { onChange: () => setSlugEdited(true) })} maxLength={140} spellCheck={false} />}
          </Field>
        </div>

        <Field label="Website" optional error={errors.website?.message} hint="The full address, starting with https://.">
          {(c) => <Input {...c} {...register("website")} type="url" inputMode="url" placeholder="https://" spellCheck={false} />}
        </Field>

        <Field
          label="Description"
          optional
          count={{ value: values.description?.length ?? 0, max: 1000 }}
          error={errors.description?.message}
          hint="What the brand does, in a sentence or two."
        >
          {(c) => <Textarea {...c} {...register("description")} rows={3} className="min-h-20" />}
        </Field>

        <Field label="Projects for this client" optional error={errors.associatedProjects?.message}>
          {(c) => (
            <Controller
              control={control}
              name="associatedProjects"
              render={({ field }) => (
                <ProjectLinker
                  projects={projects.data ?? []}
                  loading={projects.isPending}
                  value={field.value ?? []}
                  onChange={field.onChange}
                  clientId={client?.id}
                  aria-describedby={c["aria-describedby"]}
                />
              )}
            />
          )}
        </Field>

        <Controller
          control={control}
          name="isPublished"
          render={({ field }) => (
            <SwitchRow
              label="Show on the site"
              description={values.logo ? "The logo appears in the client list on the homepage." : "Add a logo for it to appear on the homepage."}
              control={(a11y) => <Switch {...a11y} checked={Boolean(field.value)} onCheckedChange={field.onChange} />}
              className="rounded-lg border border-ink/10 bg-sheet px-4 py-3.5"
            />
          )}
        />

        {client && (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="flex min-h-9 items-center gap-2 text-[0.875rem] text-signal-deep underline-offset-4 hover:underline"
          >
            <Trash2 className="size-4" aria-hidden />
            Delete client
          </button>
        )}
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-ink/10 bg-sheet px-5 py-3.5 md:px-6">
        {uploading && <p className="mr-auto text-[0.8125rem] text-graphite">Uploading…</p>}
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting || uploading || (Boolean(client) && !isDirty)}>
          {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
          {client ? "Save client" : "Add client"}
        </Button>
      </div>

      {client && (
        <ConfirmDialog
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title={`Delete “${client.name}”?`}
          description={
            linkedCount
              ? `Its ${linkedCount} project${linkedCount === 1 ? " is" : "s are"} kept, just no longer linked to a client. The logo is deleted from Cloudinary if nothing else uses it.`
              : "The logo is deleted from Cloudinary if nothing else uses it."
          }
          confirmLabel="Delete client"
          onConfirm={remove}
        />
      )}
    </form>
  );
}
