"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, ArrowUpRight, Loader2, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import { Controller, type FieldErrors, useFieldArray, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import type { SettingsDTO } from "@/lib/admin-types";
import { AVAILABILITY_OPTIONS, settingsSchema } from "@/lib/validation/settings";
import { cn } from "@/lib/utils";

import { api, queryKeys } from "../api";
import { ButtonLink } from "../button-link";
import { ErrorState } from "../feedback";
import { applyServerErrors, Field, revealFirstError } from "../form";
import { slugify } from "../format";
import { useAllProjects, useSettings, useUnsavedChangesWarning } from "../hooks";
import { ImageField } from "../media/image-field";
import { PageHeader, SaveBar, Section } from "../page-header";
import { CategoriesManager } from "./categories-manager";

const MAX_SOCIAL = 12;
const MAX_SERVICES = 12;

/** The settings this page edits. The designer's own details live on the Profile page. */
const settingsFormSchema = settingsSchema
  .pick({
    siteName: true,
    description: true,
    email: true,
    phone: true,
    whatsapp: true,
    availabilityStatus: true,
    socialLinks: true,
    services: true,
    seoDefaults: true,
  })
  .extend({
    selectedWorkLimit: z
      .number({ error: "Enter a number from 1 to 12." })
      .int({ error: "Enter a whole number." })
      .min(1, { error: "Show at least 1 project." })
      .max(12, { error: "Show 12 projects at most." }),
  });

type SettingsValues = z.input<typeof settingsFormSchema>;
type SettingsOutput = z.output<typeof settingsFormSchema>;

function toValues(s: SettingsDTO): SettingsValues {
  return {
    siteName: s.siteName,
    description: s.description,
    email: s.email,
    phone: s.phone,
    whatsapp: s.whatsapp,
    availabilityStatus: s.availabilityStatus,
    socialLinks: s.socialLinks.map((link) => ({ ...link })),
    services: s.services.map((service) => ({ ...service })),
    selectedWorkLimit: s.selectedWorkLimit,
    seoDefaults: { ...s.seoDefaults },
  };
}

const SECTIONS = [
  { id: "site", label: "Site" },
  { id: "contact", label: "Contact" },
  { id: "social", label: "Social profiles" },
  { id: "services", label: "Services" },
  { id: "homepage", label: "Homepage" },
  { id: "search", label: "Search & sharing" },
  { id: "categories", label: "Categories" },
];

const SOCIAL_SUGGESTIONS = ["Behance", "Instagram", "LinkedIn", "Dribbble", "Pinterest", "Facebook", "X", "YouTube"];

export function SettingsScreen() {
  const settings = useSettings();

  return (
    <>
      <PageHeader
        title="Settings"
        description="Contact details, social profiles, services and how the site appears in search. Changes show on the site as soon as you save."
        actions={
          <ButtonLink href="/" target="_blank" rel="noopener" variant="outline">
            View site
            <ArrowUpRight aria-hidden />
          </ButtonLink>
        }
      />
      {settings.isPending ? (
        <Layout>
          <FormSkeleton />
        </Layout>
      ) : settings.isError ? (
        <Layout>
          <ErrorState message={settings.error.message} onRetry={() => settings.refetch()} />
          <CategoriesManager id="categories" />
        </Layout>
      ) : (
        <SettingsForm settings={settings.data} />
      )}
    </>
  );
}

/** Content column with the list of sections beside it on wide screens. */
function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="grid items-start gap-8 xl:grid-cols-[11rem_minmax(0,1fr)]">
      <nav aria-label="Settings sections" className="hidden xl:sticky xl:top-10 xl:block">
        <ul className="space-y-0.5 border-l border-ink/10">
          {SECTIONS.map((section) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className="-ml-px flex min-h-8 items-center border-l border-transparent pl-4 text-[0.875rem] text-graphite transition-colors hover:border-ink/40 hover:text-ink"
              >
                {section.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="min-w-0 max-w-216 space-y-6">{children}</div>
    </div>
  );
}

function SettingsForm({ settings }: { settings: SettingsDTO }) {
  const queryClient = useQueryClient();
  const projects = useAllProjects();
  const form = useForm<SettingsValues, unknown, SettingsOutput>({
    resolver: zodResolver(settingsFormSchema),
    defaultValues: toValues(settings),
  });
  const { register, control, formState, setValue, getValues } = form;
  const { errors, isDirty, isSubmitting } = formState;
  const socials = useFieldArray({ control, name: "socialLinks" });
  const services = useFieldArray({ control, name: "services" });
  const values = useWatch({ control });
  const [uploading, setUploading] = useState(false);
  const onBusy = useCallback((busy: boolean) => setUploading(busy), []);

  useUnsavedChangesWarning(isDirty && !isSubmitting);

  // Follow the saved settings (another tab, the Profile page) while nothing here is being edited.
  useEffect(() => {
    if (!form.formState.isDirty) form.reset(toValues(settings));
  }, [settings, form]);

  async function submit(input: SettingsOutput) {
    try {
      const { data, message } = await api.patch<SettingsDTO>("/api/settings", input);
      queryClient.setQueryData(queryKeys.settings, data);
      form.reset(toValues(data));
      toast.success(message);
      // The limit shows in Selected work; the sharing image's usage in the media library.
      queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] === "selected-work" || q.queryKey[0] === "media" });
    } catch (error) {
      if (applyServerErrors(error, form.setError)) revealFirstError();
      toast.error((error as Error).message);
    }
  }

  function onInvalid(fieldErrors: FieldErrors<SettingsValues>) {
    toast.error(Object.keys(fieldErrors).length ? "Please correct the highlighted fields." : "Something needs attention.");
    revealFirstError();
  }

  const published = (projects.data ?? []).filter((p) => p.isPublished);
  const titleFor = (slug: string) => published.find((p) => p.slug === slug)?.title;
  const defaultTitle = `${values.siteName?.trim() || settings.siteName} — ${settings.profession}`;
  const siteHost = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/^https?:\/\//, "").replace(/\/$/, "");

  return (
    <>
      <Layout>
        <form id="settings-form" noValidate onSubmit={form.handleSubmit(submit, onInvalid)} className="space-y-6">
          <Section id="site" title="Site">
            <Field
              label="Site name"
              required
              error={errors.siteName?.message}
              hint="The wordmark in the header and footer, and the end of every page title."
              className="max-w-sm"
            >
              {(c) => <Input {...c} {...register("siteName")} maxLength={80} />}
            </Field>
          </Section>

          <Section
            id="contact"
            title="Contact"
            description="Leave a field empty to keep it off the site. The header’s “Let’s talk” button uses the email, or else WhatsApp, then the phone."
          >
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Email" optional error={errors.email?.message} className="md:col-span-2">
                {(c) => (
                  <Input {...c} {...register("email")} type="email" autoComplete="off" autoCapitalize="none" spellCheck={false} className="md:max-w-md" />
                )}
              </Field>
              <Field label="Phone" optional error={errors.phone?.message} hint="As visitors should dial it, e.g. +91 98765 43210.">
                {(c) => <Input {...c} {...register("phone")} type="tel" autoComplete="off" />}
              </Field>
              <Field label="WhatsApp" optional error={errors.whatsapp?.message} hint="The number with its country code. Spaces are removed.">
                {(c) => <Input {...c} {...register("whatsapp")} type="tel" inputMode="tel" autoComplete="off" />}
              </Field>
              <Field label="Availability" error={errors.availabilityStatus?.message} hint="Shown beside the contact section when set." className="md:col-span-2">
                {(c) => (
                  <Controller
                    control={control}
                    name="availabilityStatus"
                    render={({ field }) => (
                      <Select value={field.value ?? "hidden"} onValueChange={(v) => field.onChange(v)}>
                        <SelectTrigger {...c} className="w-full md:max-w-md" onBlur={field.onBlur}>
                          <SelectValue>{(v: string) => AVAILABILITY_OPTIONS.find((o) => o.value === v)?.label ?? "Not shown"}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {AVAILABILITY_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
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

          <Section
            id="social"
            title="Social profiles"
            description="In the footer, the contact section and the phone menu, in this order."
            bodyClassName="p-0 md:p-0"
          >
            {socials.fields.length > 0 ? (
              <ol className="divide-y divide-ink/8">
                {socials.fields.map((item, i) => (
                  <li key={item.id} className="grid gap-3 px-5 py-4 sm:grid-cols-[10rem_minmax(0,1fr)_auto] sm:items-start md:px-6">
                    <Field label="Name" required error={errors.socialLinks?.[i]?.label?.message}>
                      {(c) => <Input {...c} {...register(`socialLinks.${i}.label`)} list="social-names" maxLength={40} />}
                    </Field>
                    <Field label="Address" required error={errors.socialLinks?.[i]?.url?.message}>
                      {(c) => (
                        <Input
                          {...c}
                          {...register(`socialLinks.${i}.url`)}
                          type="url"
                          inputMode="url"
                          autoCapitalize="none"
                          spellCheck={false}
                          placeholder="https://"
                        />
                      )}
                    </Field>
                    <RowControls
                      label={values.socialLinks?.[i]?.label || `profile ${i + 1}`}
                      index={i}
                      count={socials.fields.length}
                      onMove={(to) => socials.move(i, to)}
                      onRemove={() => socials.remove(i)}
                      className="sm:pt-7"
                    />
                  </li>
                ))}
              </ol>
            ) : (
              <p className="px-5 py-6 text-[0.9375rem] text-graphite md:px-6">No social profiles. The site leaves the links out.</p>
            )}
            <datalist id="social-names">
              {SOCIAL_SUGGESTIONS.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
            <div className="border-t border-ink/8 px-5 py-3.5 md:px-6">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => socials.append({ label: "", url: "" }, { shouldFocus: true })}
                disabled={socials.fields.length >= MAX_SOCIAL}
              >
                <Plus aria-hidden />
                Add profile
              </Button>
            </div>
          </Section>

          <Section
            id="services"
            title="Services"
            description="What the Services page lists, in this order. Each can point to a published project as its example."
            bodyClassName="p-0 md:p-0"
          >
            {services.fields.length > 0 ? (
              <ol className="divide-y divide-ink/8">
                {services.fields.map((item, i) => {
                  const e = errors.services?.[i];
                  const example = values.services?.[i]?.exampleProject ?? "";
                  return (
                    <li key={item.id} className="px-5 py-5 md:px-6">
                      <div className="mb-4 flex items-center justify-between gap-3">
                        <p className="label text-graphite tabular">Service {String(i + 1).padStart(2, "0")}</p>
                        <RowControls
                          label={values.services?.[i]?.title || `service ${i + 1}`}
                          index={i}
                          count={services.fields.length}
                          onMove={(to) => services.move(i, to)}
                          onRemove={() => services.remove(i)}
                        />
                      </div>
                      <div className="grid gap-5 md:grid-cols-2">
                        <Field label="Title" required error={e?.title?.message}>
                          {(c) => (
                            <Input
                              {...c}
                              {...register(`services.${i}.title`, {
                                onBlur: (event) => {
                                  if (!getValues(`services.${i}.slug`)) {
                                    setValue(`services.${i}.slug`, slugify(event.target.value), { shouldDirty: true });
                                  }
                                },
                              })}
                              maxLength={80}
                            />
                          )}
                        </Field>
                        <Field label="Example project" optional error={e?.exampleProject?.message}>
                          {(c) => (
                            <Controller
                              control={control}
                              name={`services.${i}.exampleProject`}
                              render={({ field }) => (
                                <Select value={field.value || "none"} onValueChange={(v) => field.onChange(v === "none" ? "" : v)}>
                                  <SelectTrigger {...c} className="w-full" onBlur={field.onBlur}>
                                    <SelectValue>
                                      {(v: string) =>
                                        v === "none"
                                          ? "No example"
                                          : (titleFor(v) ?? (projects.isPending ? "Loading…" : `${v} (not published)`))
                                      }
                                    </SelectValue>
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="none">No example</SelectItem>
                                    {published.map((p) => (
                                      <SelectItem key={p.id} value={p.slug}>
                                        {p.title}
                                      </SelectItem>
                                    ))}
                                    {example && !projects.isPending && !titleFor(example) && (
                                      <SelectItem value={example}>{example} (not published)</SelectItem>
                                    )}
                                  </SelectContent>
                                </Select>
                              )}
                            />
                          )}
                        </Field>
                        <Field
                          label="Description"
                          required
                          className="md:col-span-2"
                          count={{ value: values.services?.[i]?.description?.length ?? 0, max: 300 }}
                          error={e?.description?.message}
                        >
                          {(c) => <Textarea {...c} {...register(`services.${i}.description`)} rows={2} className="min-h-16" />}
                        </Field>
                        <Field
                          label="Anchor"
                          required
                          error={e?.slug?.message}
                          hint={
                            <>
                              Links straight to it: <span className="font-medium text-ink">/services#{values.services?.[i]?.slug || "anchor"}</span>
                            </>
                          }
                        >
                          {(c) => <Input {...c} {...register(`services.${i}.slug`)} maxLength={80} autoCapitalize="none" spellCheck={false} />}
                        </Field>
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="px-5 py-6 text-[0.9375rem] text-graphite md:px-6">No services. The Services page shows only its heading.</p>
            )}
            <div className="border-t border-ink/8 px-5 py-3.5 md:px-6">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => services.append({ title: "", description: "", slug: "", exampleProject: "" }, { shouldFocus: true })}
                disabled={services.fields.length >= MAX_SERVICES}
              >
                <Plus aria-hidden />
                Add service
              </Button>
            </div>
          </Section>

          <Section id="homepage" title="Homepage">
            <Field
              label="Selected work"
              required
              error={errors.selectedWorkLimit?.message}
              hint={
                <>
                  How many projects the homepage shows, from 1 to 12. Choose and order them in{" "}
                  <Link href="/admin/selected-work" className="text-ink underline underline-offset-4">
                    Selected work
                  </Link>
                  ; projects chosen beyond this number aren’t shown.
                </>
              }
            >
              {(c) => (
                <Input
                  {...c}
                  {...register("selectedWorkLimit", { setValueAs: (v) => (v === "" || v === null || v === undefined ? Number.NaN : Number(v)) })}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={12}
                  className="w-24"
                />
              )}
            </Field>
          </Section>

          <Section id="search" title="Search & sharing" description="How the site appears in search results and when a link to it is shared.">
            <div className="space-y-5">
              <Field
                label="Search title"
                optional
                count={{ value: values.seoDefaults?.title?.length ?? 0, max: 120 }}
                error={errors.seoDefaults?.title?.message}
                hint="The homepage’s title in search results and browser tabs."
              >
                {(c) => <Input {...c} {...register("seoDefaults.title")} placeholder={defaultTitle} />}
              </Field>
              <Field
                label="Site description"
                optional
                count={{ value: values.description?.length ?? 0, max: 320 }}
                error={errors.description?.message}
                hint="Describes the designer to search engines, and is the default search description."
              >
                {(c) => <Textarea {...c} {...register("description")} rows={2} className="min-h-16" />}
              </Field>
              <Field
                label="Search description"
                optional
                count={{ value: values.seoDefaults?.description?.length ?? 0, max: 320 }}
                error={errors.seoDefaults?.description?.message}
                hint="Only if search results should say something other than the site description. Around 150 characters reads best."
              >
                {(c) => (
                  <Textarea
                    {...c}
                    {...register("seoDefaults.description")}
                    rows={2}
                    className="min-h-16"
                    placeholder={values.description || "Defaults to the site description"}
                  />
                )}
              </Field>
              <div className="rounded-md border border-ink/10 bg-paper/50 px-4 py-3.5" aria-label="Search result preview">
                <p className="label mb-2 text-graphite">Search preview</p>
                <p className="truncate text-[0.8125rem] text-graphite">{siteHost || "your-site"}</p>
                <p className="mt-0.5 truncate text-[1.0625rem] font-medium text-[#1a3a8f]">{values.seoDefaults?.title || defaultTitle}</p>
                <p className="mt-0.5 line-clamp-2 text-[0.875rem] text-graphite">
                  {values.seoDefaults?.description ||
                    values.description ||
                    "No description yet. Search engines will pick text from the page."}
                </p>
              </div>
              <div>
                <p className="mb-1 text-[0.875rem] font-medium">
                  Sharing image <span className="font-normal text-graphite">(optional)</span>
                </p>
                <p className="mb-3 text-[0.8125rem] leading-relaxed text-graphite">
                  Shown when a page of the site is shared on social media or in messages. 1200 × 630 pixels works best.
                </p>
                <Controller
                  control={control}
                  name="seoDefaults.ogImage"
                  render={({ field }) => (
                    <ImageField
                      value={field.value}
                      onChange={(value) => field.onChange(value)}
                      folder="profile"
                      altError={errors.seoDefaults?.ogImage?.alt?.message}
                      altHint="Describe the image, for people who can’t see it."
                      previewClassName="aspect-[1200/630] object-cover"
                      onBusyChange={onBusy}
                    />
                  )}
                />
              </div>
            </div>
          </Section>
        </form>

        <CategoriesManager id="categories" />
      </Layout>

      {isDirty && (
        <SaveBar status={uploading ? "Waiting for the upload to finish…" : "Unsaved changes"}>
          <Button type="button" variant="outline" onClick={() => form.reset()} disabled={isSubmitting}>
            Discard
          </Button>
          <Button type="submit" form="settings-form" disabled={isSubmitting || uploading}>
            {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
            Save settings
          </Button>
        </SaveBar>
      )}
    </>
  );
}

/** Move up, move down and remove, for one item of a list in the form. */
export function RowControls({
  label,
  index,
  count,
  onMove,
  onRemove,
  className,
}: {
  label: string;
  index: number;
  count: number;
  onMove: (to: number) => void;
  onRemove: () => void;
  className?: string;
}) {
  return (
    <div className={cn("flex shrink-0 items-center gap-1", className)}>
      <Button type="button" variant="ghost" size="icon-sm" disabled={index === 0} onClick={() => onMove(index - 1)} aria-label={`Move ${label} up`}>
        <ArrowUp aria-hidden />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled={index === count - 1}
        onClick={() => onMove(index + 1)}
        aria-label={`Move ${label} down`}
      >
        <ArrowDown aria-hidden />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={onRemove}
        aria-label={`Remove ${label}`}
        className="text-signal-deep hover:text-signal-deep"
      >
        <Trash2 aria-hidden />
      </Button>
    </div>
  );
}

function FormSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      {[1, 2, 3].map((rows, i) => (
        <div key={i} className="rounded-lg border border-ink/10 bg-sheet p-5 md:p-6">
          <Skeleton className="h-4 w-32 bg-ink/8" />
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {Array.from({ length: rows * 2 }, (_, j) => (
              <Skeleton key={j} className="h-10 bg-ink/6" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
