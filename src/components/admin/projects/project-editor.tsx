"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Eye, Loader2, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Controller, type FieldErrors, type FieldPath, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { ImageDTO, ProjectDTO } from "@/lib/admin-types";
import type { ImageInput } from "@/lib/validation/common";
import { type ProjectFormValues, type ProjectInput, projectSchema } from "@/lib/validation/project";
import { SLUG_PATTERN } from "@/lib/validation/common";
import { cn } from "@/lib/utils";

import { api, ApiClientError, queryKeys, refreshContent } from "../api";
import { ButtonLink } from "../button-link";
import { ConfirmDialog } from "../confirm-dialog";
import { StatusBadge } from "../feedback";
import { Field, revealFirstError, SwitchRow, TagInput } from "../form";
import { formatDate, slugify, timeAgo } from "../format";
import { useAllClients, useCategories, useDebounced, useSettings, useUnsavedChangesWarning } from "../hooks";
import { ImageField } from "../media/image-field";
import { Section } from "../page-header";
import { CategoryDialog } from "./category-dialog";
import { GalleryEditor } from "./gallery-editor";

function imageInput(image: ImageDTO): ImageInput {
  return {
    url: image.url,
    publicId: image.publicId,
    alt: image.alt,
    caption: image.caption,
    ...(image.width && { width: image.width }),
    ...(image.height && { height: image.height }),
    ...(image.tone && { tone: image.tone }),
    ...(image.transparent && { transparent: image.transparent }),
    displayOrder: image.displayOrder,
  };
}

function toFormValues(project?: ProjectDTO): ProjectFormValues {
  return {
    title: project?.title ?? "",
    slug: project?.slug ?? "",
    category: project?.category?.id ?? "",
    shortDescription: project?.shortDescription ?? "",
    description: project?.description ?? "",
    coverImage: project?.coverImage ? imageInput(project.coverImage) : null,
    galleryImages: project?.galleryImages.map(imageInput) ?? [],
    client: project?.client?.id ?? null,
    projectYear: project?.projectYear ?? null,
    projectType: project?.projectType ?? "",
    toolsUsed: project?.toolsUsed ?? [],
    isPublished: project?.isPublished ?? false,
    isFeatured: project?.isFeatured ?? false,
    seoTitle: project?.seoTitle ?? "",
    seoDescription: project?.seoDescription ?? "",
  };
}

type Intent = "save" | "publish" | "unpublish";

/**
 * Create or edit a project. Validation runs here for immediate feedback with
 * the same schema the API enforces; checks that need the database (unique
 * slug, existing category and client, selected-work room) come back from the
 * server as field errors.
 */
export function ProjectEditor({ project }: { project?: ProjectDTO }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const categories = useCategories();
  const clients = useAllClients();
  const settings = useSettings();

  const form = useForm<ProjectFormValues, unknown, ProjectInput>({
    resolver: zodResolver(projectSchema),
    defaultValues: toFormValues(project),
  });
  const { register, control, formState, setValue, setError } = form;
  const { errors, isDirty, isSubmitting } = formState;
  const values = useWatch({ control });

  const [slugEdited, setSlugEdited] = useState(Boolean(project));
  const [busy, setBusy] = useState({ cover: false, gallery: false });
  const [addingCategory, setAddingCategory] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [leaveTo, setLeaveTo] = useState<string | null>(null);
  // The ref is read by the submit callbacks; the state drives which button shows a spinner.
  const intent = useRef<Intent>("save");
  const [running, setRunning] = useState<Intent>("save");

  useUnsavedChangesWarning(isDirty && !isSubmitting);

  // The stored project can change elsewhere (the list's publish menu, selected work, another tab),
  // and the router keeps this page's state between visits. Without unsaved edits, follow the server.
  useEffect(() => {
    if (project && !form.formState.isDirty) form.reset(toFormValues(project));
  }, [project, form]);

  const onCoverBusy = useCallback((b: boolean) => setBusy((s) => (s.cover === b ? s : { ...s, cover: b })), []);
  const onGalleryBusy = useCallback((b: boolean) => setBusy((s) => (s.gallery === b ? s : { ...s, gallery: b })), []);
  const uploading = busy.cover || busy.gallery;

  /* Slug availability, checked as it's typed. */
  const slug = useDebounced((values.slug ?? "").trim().toLowerCase(), 400);
  const slugCheck = useQuery({
    queryKey: ["slug-check", slug],
    enabled: SLUG_PATTERN.test(slug) && slug !== project?.slug,
    queryFn: async () => {
      try {
        return (await api.get<ProjectDTO>(`/api/projects/slug/${slug}`)).data.id;
      } catch (error) {
        if (error instanceof ApiClientError && error.status === 404) return null;
        throw error;
      }
    },
    staleTime: 10_000,
  });
  const slugTaken = slugCheck.data && slugCheck.data !== project?.id && slug !== project?.slug;

  async function submit(input: ProjectInput) {
    try {
      const { data, message } = project
        ? await api.patch<ProjectDTO>(`/api/projects/${project.id}`, input)
        : await api.post<ProjectDTO>("/api/projects", input);
      queryClient.setQueryData(queryKeys.project(data.id), data);
      form.reset(toFormValues(data));
      toast.success(
        intent.current === "publish" ? "Project published." : intent.current === "unpublish" ? "Project moved to drafts." : message,
      );
      refreshContent(queryClient);
      if (!project) {
        // The router keeps this page's state for later visits: leave it blank for the next new project.
        form.reset(toFormValues());
        setSlugEdited(false);
        router.replace(`/admin/projects/${data.id}/edit`);
      }
    } catch (error) {
      if (intent.current === "publish") setValue("isPublished", false);
      if (error instanceof ApiClientError && error.errors) {
        for (const [path, text] of Object.entries(error.errors)) {
          if (path !== "_") setError(path as FieldPath<ProjectFormValues>, { type: "server", message: text });
        }
        revealFirstError();
      }
      toast.error((error as Error).message);
    }
  }

  function onInvalid(fieldErrors: FieldErrors<ProjectFormValues>) {
    if (intent.current === "publish") setValue("isPublished", false);
    const publishing = intent.current === "publish" && (fieldErrors.coverImage || fieldErrors.galleryImages);
    toast.error(publishing ? "Add a cover and describe every image before publishing." : "Please correct the highlighted fields.");
    revealFirstError();
  }

  function save(next: Intent) {
    intent.current = next;
    setRunning(next);
    if (next === "publish") setValue("isPublished", true, { shouldDirty: true });
    if (next === "unpublish") {
      setValue("isPublished", false, { shouldDirty: true });
      setValue("isFeatured", false, { shouldDirty: true });
    }
    return form.handleSubmit(submit, onInvalid)();
  }

  async function remove() {
    if (!project) return;
    try {
      const { message } = await api.delete(`/api/projects/${project.id}`);
      form.reset(toFormValues(project));
      toast.success(message);
      queryClient.removeQueries({ queryKey: queryKeys.project(project.id) });
      refreshContent(queryClient);
      router.push("/admin/projects");
    } catch (error) {
      toast.error((error as Error).message);
      throw error;
    }
  }

  function leave(href: string) {
    if (isDirty) setLeaveTo(href);
    else router.push(href);
  }

  const galleryErrors = {
    root: errors.galleryImages?.message ?? errors.galleryImages?.root?.message,
    items: Object.fromEntries(
      (Array.isArray(errors.galleryImages) ? errors.galleryImages : []).map((e, i) => [
        i,
        e ? { alt: e.alt?.message, caption: e.caption?.message } : undefined,
      ]),
    ),
  };

  const published = Boolean(project?.isPublished);
  const siteName = settings.data?.siteName ?? "";
  const siteHost = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/^https?:\/\//, "").replace(/\/$/, "");

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void save("save");
      }}
    >
      {/* Bar that stays in view: where you are, status, and the save action. */}
      <div className="sticky top-14 z-30 -mx-4 mb-8 border-b border-ink/10 bg-paper/92 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 md:-mx-8 md:px-8 lg:top-0 lg:-mx-10 lg:px-10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => leave("/admin/projects")}
            className="-ml-2 grid size-10 shrink-0 place-items-center rounded-md text-graphite hover:bg-ink/5 hover:text-ink"
            aria-label="Back to projects"
          >
            <ArrowLeft className="size-4" aria-hidden />
          </button>
          <div className="min-w-0 flex-1">
            <p className="label text-graphite">{project ? "Edit project" : "New project"}</p>
            <h1 className="truncate text-[1.0625rem] font-semibold tracking-[-0.01em] md:text-[1.25rem]">
              {values.title?.trim() || (project ? project.title : "Untitled project")}
            </h1>
          </div>
          <div className="hidden items-center gap-3 sm:flex">
            {isDirty ? (
              <span className="flex items-center gap-1.5 text-[0.8125rem] text-graphite">
                <span aria-hidden className="size-1.5 rounded-full bg-signal" />
                Unsaved changes
              </span>
            ) : (
              project && <StatusBadge tone={published ? "live" : "draft"}>{published ? "Published" : "Draft"}</StatusBadge>
            )}
          </div>
          {project && (
            <ButtonLink href={`/admin/preview/${project.id}`} target="_blank" variant="outline" className="hidden md:inline-flex">
              <Eye aria-hidden />
              Preview
            </ButtonLink>
          )}
          <Button type="submit" disabled={isSubmitting || uploading || (Boolean(project) && !isDirty)}>
            {isSubmitting && running === "save" && <Loader2 className="animate-spin" aria-hidden />}
            {project ? (isDirty ? "Save" : "Saved") : "Save draft"}
          </Button>
        </div>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-6">
          <Section title="Basic info" description="The project as visitors meet it.">
            <div className="space-y-5">
              <Field label="Title" required error={errors.title?.message} hint="The brand or title exactly as it appears on the work.">
                {(c) => (
                  <Input
                    {...c}
                    {...register("title", {
                      onChange: (e) => {
                        if (!slugEdited) setValue("slug", slugify(e.target.value), { shouldDirty: true, shouldValidate: formState.isSubmitted });
                      },
                    })}
                    maxLength={140}
                  />
                )}
              </Field>
              <Field
                label="Slug"
                required
                error={errors.slug?.message ?? (slugTaken ? "Another project already uses this slug." : undefined)}
                hint={
                  SLUG_PATTERN.test(values.slug ?? "") ? (
                    <>
                      Address: <span className="font-medium text-ink">/work/{values.slug}</span>
                      {project?.isPublished && values.slug !== project.slug && " — changing it breaks links already shared."}
                    </>
                  ) : (
                    "Lowercase letters, numbers and hyphens. Filled in from the title."
                  )
                }
              >
                {(c) => (
                  <Input
                    {...c}
                    {...register("slug", { onChange: () => setSlugEdited(true) })}
                    maxLength={140}
                    autoCapitalize="none"
                    spellCheck={false}
                    {...(slugTaken && { "aria-invalid": true })}
                  />
                )}
              </Field>
              <Field
                label="Short description"
                optional
                count={{ value: values.shortDescription?.length ?? 0, max: 400 }}
                error={errors.shortDescription?.message}
                hint="One or two sentences, used on the project page and in search results. Leave empty rather than guess."
              >
                {(c) => <Textarea {...c} {...register("shortDescription")} rows={2} className="min-h-16" />}
              </Field>
              <Field
                label="Description"
                optional
                count={{ value: values.description?.length ?? 0, max: 8000 }}
                error={errors.description?.message}
                hint="The brief, the approach and the outcome, if known."
              >
                {(c) => <Textarea {...c} {...register("description")} rows={6} className="min-h-36" />}
              </Field>
            </div>
          </Section>

          <Section title="Project details" description="Shown as facts on the project page. Fill in only what is confirmed.">
            <div className="grid gap-5 md:grid-cols-[10rem_minmax(0,1fr)]">
              <Field label="Year" optional error={errors.projectYear?.message}>
                {(c) => (
                  <Input
                    {...c}
                    {...register("projectYear", { setValueAs: (v) => (v === "" || v === null || v === undefined ? null : Number(v)) })}
                    type="number"
                    inputMode="numeric"
                    min={1950}
                    max={2100}
                    placeholder="e.g. 2025"
                  />
                )}
              </Field>
              <Field label="Format" optional error={errors.projectType?.message} hint="What the pieces are, e.g. Social media posts, Brochure, Packaging.">
                {(c) => <Input {...c} {...register("projectType")} maxLength={120} />}
              </Field>
              <Field
                label="Tools"
                optional
                className="md:col-span-2"
                error={errors.toolsUsed?.message}
                hint="Press Enter or comma after each, e.g. Illustrator, Photoshop."
              >
                {(c) => (
                  <Controller
                    control={control}
                    name="toolsUsed"
                    render={({ field }) => <TagInput {...c} value={field.value ?? []} onChange={field.onChange} placeholder="Add a tool" />}
                  />
                )}
              </Field>
            </div>
          </Section>

          <Section title="Client & category">
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Category" required error={errors.category?.message}>
                {(c) => (
                  <div className="flex gap-2">
                    <Controller
                      control={control}
                      name="category"
                      render={({ field }) => (
                        <Select value={field.value || null} onValueChange={(v) => field.onChange(v ?? "")}>
                          <SelectTrigger {...c} className="min-w-0 flex-1" onBlur={field.onBlur}>
                            <SelectValue placeholder={categories.isPending ? "Loading…" : "Choose a category"}>
                              {(v: string | null) => categories.data?.find((cat) => cat.id === v)?.name ?? "Choose a category"}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {categories.data?.map((cat) => (
                              <SelectItem key={cat.id} value={cat.id}>
                                {cat.name}
                                {!cat.isActive && <span className="text-graphite"> (hidden)</span>}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    <Button type="button" variant="outline" size="icon" onClick={() => setAddingCategory(true)} aria-label="New category">
                      <Plus aria-hidden />
                    </Button>
                  </div>
                )}
              </Field>
              <Field
                label="Client"
                optional
                error={errors.client?.message}
                hint={
                  <>
                    The brand the work was made for. Add new clients on the{" "}
                    <Link href="/admin/clients" className="text-ink underline underline-offset-4">
                      Clients
                    </Link>{" "}
                    page.
                  </>
                }
              >
                {(c) => (
                  <Controller
                    control={control}
                    name="client"
                    render={({ field }) => (
                      <Select value={field.value ?? "none"} onValueChange={(v) => field.onChange(v === "none" ? null : v)}>
                        <SelectTrigger {...c} className="w-full" onBlur={field.onBlur}>
                          <SelectValue>
                            {(v: string) => (v === "none" ? "No client" : (clients.data?.find((cl) => cl.id === v)?.name ?? "Loading…"))}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">No client</SelectItem>
                          {clients.data?.map((cl) => (
                            <SelectItem key={cl.id} value={cl.id}>
                              {cl.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                )}
              </Field>
            </div>
          </Section>

          <Section title="Cover image" description="Represents the project in lists, on the homepage and when shared.">
            <Controller
              control={control}
              name="coverImage"
              render={({ field }) => (
                <ImageField
                  value={field.value}
                  onChange={(v) => field.onChange(v)}
                  folder="projects"
                  error={errors.coverImage?.message}
                  altError={errors.coverImage?.alt?.message}
                  altRequired={Boolean(values.isPublished)}
                  onBusyChange={onCoverBusy}
                />
              )}
            />
          </Section>

          <Section title="Project gallery" description="Every piece shown on the project page, in this order. Drag to reorder.">
            <Controller
              control={control}
              name="galleryImages"
              render={({ field }) => (
                <GalleryEditor
                  images={field.value ?? []}
                  onChange={field.onChange}
                  errors={galleryErrors}
                  coverUrl={values.coverImage?.url}
                  onUseAsCover={(image) => setValue("coverImage", { ...image, displayOrder: 0 }, { shouldDirty: true })}
                  onBusyChange={onGalleryBusy}
                />
              )}
            />
          </Section>

          <Section title="SEO" description="How the project appears in search results and when shared. Empty fields fall back to the title and short description.">
            <div className="space-y-5">
              <Field label="SEO title" optional count={{ value: values.seoTitle?.length ?? 0, max: 120 }} error={errors.seoTitle?.message}>
                {(c) => <Input {...c} {...register("seoTitle")} placeholder={values.title || "Defaults to the title"} />}
              </Field>
              <Field
                label="SEO description"
                optional
                count={{ value: values.seoDescription?.length ?? 0, max: 320 }}
                error={errors.seoDescription?.message}
                hint="Around 150 characters reads best in search results."
              >
                {(c) => (
                  <Textarea
                    {...c}
                    {...register("seoDescription")}
                    rows={2}
                    className="min-h-16"
                    placeholder={values.shortDescription || "Defaults to the short description"}
                  />
                )}
              </Field>
              <div className="rounded-md border border-ink/10 bg-paper/50 px-4 py-3.5" aria-label="Search result preview">
                <p className="label mb-2 text-graphite">Search preview</p>
                <p className="truncate text-[0.8125rem] text-graphite">
                  {siteHost || "your-site"} › work › {values.slug || "slug"}
                </p>
                <p className="mt-0.5 truncate text-[1.0625rem] font-medium text-[#1a3a8f]">
                  {(values.seoTitle || values.title || "Project title") + (siteName ? ` — ${siteName}` : "")}
                </p>
                <p className="mt-0.5 line-clamp-2 text-[0.875rem] text-graphite">
                  {values.seoDescription || values.shortDescription || "No description yet. Search engines will pick text from the page."}
                </p>
              </div>
            </div>
          </Section>
        </div>

        <aside className="space-y-6 xl:sticky xl:top-28">
          <Section title="Publishing">
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <StatusBadge tone={published ? "live" : "draft"}>{published ? "Published" : project ? "Draft" : "Not saved yet"}</StatusBadge>
                {project && (
                  <span className="text-[0.8125rem] text-graphite" title={formatDate(project.updatedAt)}>
                    Saved {timeAgo(project.updatedAt)}
                  </span>
                )}
              </div>
              <p className="text-[0.875rem] leading-relaxed text-graphite">
                {published
                  ? "Visible on the work page and at its own address."
                  : "Drafts are only visible here. Publishing needs a cover image and alt text for every image."}
              </p>

              <Controller
                control={control}
                name="isFeatured"
                render={({ field }) => (
                  <SwitchRow
                    label="Selected work"
                    description={
                      values.isPublished ? (
                        <>
                          Shown on the homepage. Arrange it in{" "}
                          <Link href="/admin/selected-work" className="text-ink underline underline-offset-4">
                            Selected work
                          </Link>
                          .
                        </>
                      ) : (
                        "Publish the project first."
                      )
                    }
                    control={(a11y) => (
                      <Switch
                        {...a11y}
                        checked={Boolean(field.value)}
                        disabled={!values.isPublished}
                        onCheckedChange={(checked) => field.onChange(checked)}
                      />
                    )}
                  />
                )}
              />
              {errors.isFeatured?.message && <p className="-mt-2 text-[0.8125rem] text-signal-deep">{errors.isFeatured.message}</p>}

              <div className="flex flex-col gap-2 border-t border-ink/8 pt-5">
                {published ? (
                  <>
                    <Button type="button" onClick={() => save("save")} disabled={isSubmitting || uploading || !isDirty}>
                      {isSubmitting && running === "save" && <Loader2 className="animate-spin" aria-hidden />}
                      Save changes
                    </Button>
                    <Button type="button" variant="outline" onClick={() => save("unpublish")} disabled={isSubmitting || uploading}>
                      {isSubmitting && running === "unpublish" && <Loader2 className="animate-spin" aria-hidden />}
                      Unpublish
                    </Button>
                  </>
                ) : (
                  <>
                    <Button type="button" onClick={() => save("publish")} disabled={isSubmitting || uploading}>
                      {isSubmitting && running === "publish" && <Loader2 className="animate-spin" aria-hidden />}
                      {project ? "Publish" : "Save and publish"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => save("save")}
                      disabled={isSubmitting || uploading || (Boolean(project) && !isDirty)}
                    >
                      {isSubmitting && running === "save" && <Loader2 className="animate-spin" aria-hidden />}
                      Save draft
                    </Button>
                  </>
                )}
                {uploading && <p className="text-[0.8125rem] text-graphite">Waiting for uploads to finish…</p>}
              </div>

              {project && (
                <div className="flex flex-col gap-1 border-t border-ink/8 pt-4 text-[0.875rem]">
                  <a
                    href={`/admin/preview/${project.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex min-h-9 items-center gap-2 text-ink underline-offset-4 hover:underline"
                  >
                    <Eye className="size-4" aria-hidden />
                    Preview the project page
                  </a>
                  {isDirty && <p className="-mt-1 pl-6 text-[0.8125rem] text-graphite">Shows the last saved version.</p>}
                  {published && (
                    <a
                      href={`/work/${project.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex min-h-9 items-center gap-2 pl-6 text-graphite underline-offset-4 hover:text-ink hover:underline"
                    >
                      View on the site
                    </a>
                  )}
                </div>
              )}
            </div>
          </Section>

          {project && (
            <div className="px-1">
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className={cn("flex min-h-9 items-center gap-2 text-[0.875rem] text-signal-deep underline-offset-4 hover:underline")}
              >
                <Trash2 className="size-4" aria-hidden />
                Delete project
              </button>
            </div>
          )}
        </aside>
      </div>

      <CategoryDialog
        open={addingCategory}
        onOpenChange={setAddingCategory}
        onCreated={(category) => setValue("category", category.id, { shouldDirty: true, shouldValidate: true })}
      />

      {project && (
        <ConfirmDialog
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title={`Delete “${project.title}”?`}
          description="The project and its details are removed for good. Images only this project used are deleted from Cloudinary; its client is kept."
          confirmLabel="Delete project"
          onConfirm={remove}
        />
      )}

      <ConfirmDialog
        open={leaveTo !== null}
        onOpenChange={(open) => !open && setLeaveTo(null)}
        title="Leave without saving?"
        description="Your changes to this project will be lost."
        confirmLabel="Discard changes"
        onConfirm={async () => {
          const href = leaveTo!;
          form.reset();
          setSlugEdited(Boolean(project));
          router.push(href);
        }}
      />
    </form>
  );
}
