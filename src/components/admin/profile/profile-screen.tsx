"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Eye, EyeOff, Loader2, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ComponentProps, type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import type { SettingsDTO } from "@/lib/admin-types";
import type { AdminSession } from "@/lib/server/auth";
import { zoneLabel } from "@/lib/site-profile";
import { type AccountInput, accountSchema, PASSWORD_MIN } from "@/lib/validation/auth";
import { settingsSchema } from "@/lib/validation/settings";

import { api, queryKeys } from "../api";
import { ButtonLink } from "../button-link";
import { ErrorState } from "../feedback";
import { applyServerErrors, Field, revealFirstError } from "../form";
import { useSettings, useUnsavedChangesWarning } from "../hooks";
import { ImageField } from "../media/image-field";
import { PageHeader, SaveBar, Section } from "../page-header";
import { RowControls } from "../settings/settings-screen";
import { useAdmin } from "../session-context";

const MAX_EXPERIENCE = 12;
const BIO_PARAGRAPHS = 8;
const BIO_PARAGRAPH_MAX = 1200;

/** Paragraphs from the bio box: split on blank lines, single line breaks joined. */
function paragraphs(text: string) {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
}

/** The designer profile: the settings fields that describe the person, with the bio as one text box. */
const profileSchema = settingsSchema
  .pick({
    designerName: true,
    profession: true,
    location: true,
    timezone: true,
    introduction: true,
    profileImage: true,
    experience: true,
  })
  .extend({ bio: z.string() })
  .superRefine((values, ctx) => {
    const bio = paragraphs(values.bio);
    if (bio.length > BIO_PARAGRAPHS) {
      ctx.addIssue({
        code: "custom",
        path: ["bio"],
        message: `Keep the bio to ${BIO_PARAGRAPHS} paragraphs or fewer.`,
      });
    }
    const long = bio.findIndex((p) => p.length > BIO_PARAGRAPH_MAX);
    if (long >= 0) {
      ctx.addIssue({
        code: "custom",
        path: ["bio"],
        message: `Paragraph ${long + 1} is over ${BIO_PARAGRAPH_MAX.toLocaleString("en")} characters. Split it with a blank line.`,
      });
    }
    if (values.profileImage && !values.profileImage.alt?.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["profileImage", "alt"],
        message: "Describe the portrait for people using screen readers.",
      });
    }
  });

type ProfileValues = z.input<typeof profileSchema>;
type ProfileOutput = z.output<typeof profileSchema>;

function toValues(settings: SettingsDTO): ProfileValues {
  return {
    designerName: settings.designerName,
    profession: settings.profession,
    location: { ...settings.location },
    timezone: settings.timezone,
    introduction: settings.introduction,
    profileImage: settings.profileImage,
    bio: settings.bio.join("\n\n"),
    experience: settings.experience.map((item) => ({ ...item })),
  };
}

/** Who the site is about, and the signed-in admin's own sign-in details. */
export function ProfileScreen() {
  const settings = useSettings();

  return (
    <>
      <PageHeader
        title="Profile"
        description="Who the site is about. Changes show on the site as soon as you save."
        actions={
          <ButtonLink href="/about" target="_blank" rel="noopener" variant="outline">
            View About page
            <ArrowUpRight aria-hidden />
          </ButtonLink>
        }
      />
      {settings.isPending ? (
        <Layout main={<FormSkeleton />} aside={<AccountForm />} />
      ) : settings.isError ? (
        <Layout
          main={<ErrorState message={settings.error.message} onRetry={() => settings.refetch()} />}
          aside={<AccountForm />}
        />
      ) : (
        <DesignerForm settings={settings.data} aside={<AccountForm />} />
      )}
    </>
  );
}

function Layout({ main, aside }: { main: ReactNode; aside: ReactNode }) {
  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem] xl:gap-8">
      <div className="min-w-0">{main}</div>
      <aside className="min-w-0 xl:sticky xl:top-10">{aside}</aside>
    </div>
  );
}

function DesignerForm({ settings, aside }: { settings: SettingsDTO; aside: ReactNode }) {
  const queryClient = useQueryClient();
  const form = useForm<ProfileValues, unknown, ProfileOutput>({
    resolver: zodResolver(profileSchema),
    defaultValues: toValues(settings),
  });
  const { register, control, formState } = form;
  const { errors, isDirty, isSubmitting } = formState;
  const [uploading, setUploading] = useState(false);
  const onBusy = useCallback((busy: boolean) => setUploading(busy), []);
  const bio = useWatch({ control, name: "bio" });
  const introduction = useWatch({ control, name: "introduction" });
  const timezone = useWatch({ control, name: "timezone" });
  const bioCount = paragraphs(bio ?? "").length;
  const experience = useFieldArray({ control, name: "experience" });
  const roles = useWatch({ control, name: "experience" });

  useUnsavedChangesWarning(isDirty && !isSubmitting);

  // Follow the saved settings (another tab, the Settings page) while nothing here is being edited.
  useEffect(() => {
    if (!form.formState.isDirty) form.reset(toValues(settings));
  }, [settings, form]);

  async function submit({ bio, ...values }: ProfileOutput) {
    try {
      const { data } = await api.patch<SettingsDTO>("/api/settings", { ...values, bio: paragraphs(bio) });
      queryClient.setQueryData(queryKeys.settings, data);
      form.reset(toValues(data));
      toast.success("Profile saved.");
      // The portrait's usage shows in the media library.
      queryClient.invalidateQueries({ queryKey: ["media"] });
    } catch (error) {
      if (applyServerErrors(error, form.setError, (path) => (path.startsWith("bio") ? "bio" : path)))
        revealFirstError();
      toast.error((error as Error).message);
    }
  }

  return (
    <>
      <Layout
        main={
          <form
            id="profile-form"
            noValidate
            onSubmit={form.handleSubmit(submit, () => revealFirstError())}
            className="space-y-6"
          >
            <Section title="Designer" description="Your name and work, as the site introduces you.">
              <div className="grid gap-5 md:grid-cols-2">
                <Field
                  label="Full name"
                  required
                  error={errors.designerName?.message}
                  hint="On the About page, in the footer’s copyright line and in search results."
                >
                  {(c) => <Input {...c} {...register("designerName")} maxLength={80} autoComplete="name" />}
                </Field>
                <Field
                  label="Profession"
                  required
                  error={errors.profession?.message}
                  hint="In the homepage heading, page titles and the footer, e.g. Graphic Designer."
                >
                  {(c) => <Input {...c} {...register("profession")} maxLength={80} autoComplete="organization-title" />}
                </Field>
              </div>
            </Section>

            <Section
              title="About text"
              description="Your words, in your voice. Leave out anything that isn’t confirmed."
            >
              <div className="space-y-5">
                <Field
                  label="Bio"
                  optional
                  error={errors.bio?.message}
                  hint={
                    <>
                      Separate paragraphs with a blank line. The first opens the homepage; all of them appear on the
                      About page.{" "}
                      <span className="tabular">
                        {bioCount} of {BIO_PARAGRAPHS} paragraphs.
                      </span>
                    </>
                  }
                >
                  {(c) => <Textarea {...c} {...register("bio")} rows={10} className="min-h-56 leading-relaxed" />}
                </Field>
                <Field
                  label="Short introduction"
                  optional
                  count={{ value: introduction?.length ?? 0, max: 400 }}
                  error={errors.introduction?.message}
                  hint="Opens the homepage only when the bio is empty."
                >
                  {(c) => <Textarea {...c} {...register("introduction")} rows={2} className="min-h-16" />}
                </Field>
              </div>
            </Section>

            <Section
              title="Experience"
              description="Studios, agencies and roles, newest first. Shown on the About page; with none, the section is hidden."
              bodyClassName="p-0 md:p-0"
            >
              {experience.fields.length > 0 ? (
                <ol className="divide-y divide-ink/8">
                  {experience.fields.map((item, i) => {
                    const e = errors.experience?.[i];
                    const label = roles?.[i]?.role || `role ${i + 1}`;
                    return (
                      <li key={item.id} className="px-5 py-5 md:px-6">
                        <div className="mb-4 flex items-center justify-between gap-3">
                          <p className="label text-graphite tabular">Role {String(i + 1).padStart(2, "0")}</p>
                          <RowControls
                            label={label}
                            index={i}
                            count={experience.fields.length}
                            onMove={(to) => experience.move(i, to)}
                            onRemove={() => experience.remove(i)}
                          />
                        </div>
                        <div className="grid gap-5 md:grid-cols-2">
                          <Field label="Role" required error={e?.role?.message} hint="e.g. Senior Graphic Designer.">
                            {(c) => <Input {...c} {...register(`experience.${i}.role`)} maxLength={80} />}
                          </Field>
                          <Field label="Studio or company" required error={e?.company?.message}>
                            {(c) => <Input {...c} {...register(`experience.${i}.company`)} maxLength={80} />}
                          </Field>
                          <Field
                            label="Started"
                            optional
                            error={e?.start?.message}
                            hint="A year or month, e.g. 2022 or Mar 2022."
                          >
                            {(c) => <Input {...c} {...register(`experience.${i}.start`)} maxLength={20} />}
                          </Field>
                          <Field
                            label="Ended"
                            optional
                            error={e?.end?.message}
                            hint="Leave empty for your current role: it shows “Present”."
                          >
                            {(c) => <Input {...c} {...register(`experience.${i}.end`)} maxLength={20} />}
                          </Field>
                          <Field label="Location" optional error={e?.location?.message} hint="e.g. Srinagar or Remote.">
                            {(c) => <Input {...c} {...register(`experience.${i}.location`)} maxLength={80} />}
                          </Field>
                          <Field
                            label="What you did"
                            optional
                            className="md:col-span-2"
                            count={{ value: roles?.[i]?.description?.length ?? 0, max: 300 }}
                            error={e?.description?.message}
                          >
                            {(c) => (
                              <Textarea
                                {...c}
                                {...register(`experience.${i}.description`)}
                                rows={2}
                                className="min-h-16"
                              />
                            )}
                          </Field>
                          <Field
                            label="Clients"
                            optional
                            className="md:col-span-2"
                            error={e?.clients?.message}
                            hint="Separate names with commas. Each one shows as a pill."
                          >
                            {(c) => <Input {...c} {...register(`experience.${i}.clients`)} maxLength={400} />}
                          </Field>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <p className="px-5 py-6 text-[0.9375rem] text-graphite md:px-6">
                  No roles yet. The About page leaves the Experience section out.
                </p>
              )}
              <div className="border-t border-ink/8 px-5 py-3.5 md:px-6">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    experience.append(
                      { role: "", company: "", location: "", start: "", end: "", description: "", clients: "" },
                      { shouldFocus: true },
                    )
                  }
                  disabled={experience.fields.length >= MAX_EXPERIENCE}
                >
                  <Plus aria-hidden />
                  Add role
                </Button>
              </div>
            </Section>

            <Section title="Portrait" description="On the About page, and among the cards at the top of the homepage.">
              <Controller
                control={control}
                name="profileImage"
                render={({ field }) => (
                  <ImageField
                    value={field.value}
                    onChange={(value) => field.onChange(value)}
                    folder="profile"
                    altRequired
                    altError={errors.profileImage?.alt?.message}
                    altHint="Say who is shown and what the photo looks like, for people using screen readers."
                    previewClassName="aspect-[4/5] object-cover"
                    onBusyChange={onBusy}
                  />
                )}
              />
            </Section>

            <Section
              title="Location & time"
              description="Where you work from. The header shows it with your local time."
            >
              <div className="grid gap-5 md:grid-cols-2">
                <Field label="City" optional error={errors.location?.city?.message}>
                  {(c) => <Input {...c} {...register("location.city")} maxLength={80} autoComplete="address-level2" />}
                </Field>
                <Field
                  label="Region"
                  optional
                  error={errors.location?.region?.message}
                  hint="e.g. Kashmir. Shown after the city."
                >
                  {(c) => (
                    <Input {...c} {...register("location.region")} maxLength={80} autoComplete="address-level1" />
                  )}
                </Field>
                <Field label="Country" optional error={errors.location?.country?.message}>
                  {(c) => <Input {...c} {...register("location.country")} maxLength={80} autoComplete="country-name" />}
                </Field>
                <Field
                  label="Country code"
                  optional
                  error={errors.location?.countryCode?.message}
                  hint="Two letters, e.g. IN. Used in search engines’ structured data."
                >
                  {(c) => (
                    <Input
                      {...c}
                      {...register("location.countryCode")}
                      maxLength={2}
                      autoComplete="country"
                      className="w-24 uppercase"
                    />
                  )}
                </Field>
                <Field
                  label="Time zone"
                  required
                  className="md:col-span-2"
                  error={errors.timezone?.message}
                  hint={<ZonePreview timezone={timezone ?? ""} />}
                >
                  {(c) => <TimeZoneInput {...c} {...register("timezone")} />}
                </Field>
              </div>
            </Section>
          </form>
        }
        aside={aside}
      />

      {isDirty && (
        <SaveBar status={uploading ? "Waiting for the upload to finish…" : "Unsaved changes"}>
          <Button type="button" variant="outline" onClick={() => form.reset()} disabled={isSubmitting}>
            Discard
          </Button>
          <Button type="submit" form="profile-form" disabled={isSubmitting || uploading}>
            {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
            Save profile
          </Button>
        </SaveBar>
      )}
    </>
  );
}

/** A text field with the browser's list of IANA zones as suggestions. */
function TimeZoneInput(props: ComponentProps<typeof Input>) {
  const listId = `${props.id}-zones`;
  const zones = useMemo(
    () => (typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : []),
    [],
  );
  return (
    <>
      <Input
        {...props}
        list={listId}
        maxLength={64}
        autoCapitalize="none"
        spellCheck={false}
        placeholder="e.g. Asia/Kolkata"
      />
      <datalist id={listId}>
        {zones.map((zone) => (
          <option key={zone} value={zone} />
        ))}
      </datalist>
    </>
  );
}

/** "The header shows 14:05 IST." for a valid zone; how to write one otherwise. */
function ZonePreview({ timezone }: { timezone: string }) {
  const clock = localClock(timezone.trim());
  if (!clock) return <>A zone name such as Asia/Kolkata. Start typing for suggestions.</>;
  return (
    <>
      The header shows <span className="font-medium text-ink tabular">{clock}</span> right now.
    </>
  );
}

/** "14:05 IST" in the zone, or null when the zone isn't valid. */
function localClock(timeZone: string) {
  const now = new Date();
  try {
    const time = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit" }).format(now);
    const label = zoneLabel(timeZone, now);
    return label ? `${time} ${label}` : time;
  } catch {
    return null;
  }
}

/* ---------- Sign-in details ---------- */

type AccountValues = z.input<typeof accountSchema>;

function accountValues(admin: Pick<AdminSession, "name" | "email">): AccountValues {
  return { name: admin.name, email: admin.email, currentPassword: "", newPassword: "", confirmPassword: "" };
}

/**
 * The signed-in admin's name, email and password. Separate from the designer
 * profile: it is never shown on the site. Changing the email or password asks
 * for the current password; a new password signs out every other session.
 */
function AccountForm() {
  const admin = useAdmin();
  const router = useRouter();
  const [show, setShow] = useState(false);
  const form = useForm<AccountValues, unknown, AccountInput>({
    resolver: zodResolver(accountSchema),
    defaultValues: accountValues(admin),
  });
  const { register, control, formState } = form;
  const { errors, isDirty, isSubmitting } = formState;
  const email = useWatch({ control, name: "email" });
  const newPassword = useWatch({ control, name: "newPassword" });
  const needsCurrent = (email ?? "").trim().toLowerCase() !== admin.email || Boolean(newPassword);

  async function submit(values: AccountInput) {
    if (needsCurrent && !values.currentPassword) {
      form.setError("currentPassword", { message: "Enter your current password to make this change." });
      revealFirstError();
      return;
    }
    try {
      const { data } = await api.patch<AdminSession>("/api/profile", values);
      form.reset(accountValues(data));
      setShow(false);
      toast.success(
        values.newPassword ? "Password changed. Other devices have been signed out." : "Sign-in details saved.",
      );
      // The sidebar shows the name and email from the server.
      router.refresh();
    } catch (error) {
      if (applyServerErrors(error, form.setError)) revealFirstError();
      toast.error((error as Error).message);
    }
  }

  const passwordType = show ? "text" : "password";

  return (
    <Section title="Sign-in details" description="For this dashboard only. Never shown on the site.">
      <form noValidate onSubmit={form.handleSubmit(submit, () => revealFirstError())} className="space-y-5">
        <Field label="Name" required error={errors.name?.message} hint="Shown in the dashboard.">
          {(c) => <Input {...c} {...register("name")} maxLength={80} autoComplete="name" />}
        </Field>
        <Field label="Email" required error={errors.email?.message} hint="You sign in with it.">
          {(c) => (
            <Input
              {...c}
              {...register("email")}
              type="email"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
            />
          )}
        </Field>

        <div className="space-y-5 border-t border-ink/8 pt-5">
          <Field
            label="New password"
            optional
            error={errors.newPassword?.message}
            hint={`At least ${PASSWORD_MIN} characters. Signs you out on other devices.`}
          >
            {(c) => <Input {...c} {...register("newPassword")} type={passwordType} autoComplete="new-password" />}
          </Field>
          {newPassword && (
            <Field label="Repeat new password" required error={errors.confirmPassword?.message}>
              {(c) => <Input {...c} {...register("confirmPassword")} type={passwordType} autoComplete="new-password" />}
            </Field>
          )}
          {needsCurrent && (
            <Field
              label="Current password"
              required
              error={errors.currentPassword?.message}
              hint="Needed to change your email or password."
            >
              {(c) => (
                <Input {...c} {...register("currentPassword")} type={passwordType} autoComplete="current-password" />
              )}
            </Field>
          )}
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-pressed={show}
            className="flex min-h-9 items-center gap-2 text-[0.8125rem] text-graphite hover:text-ink"
          >
            {show ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
            {show ? "Hide passwords" : "Show passwords"}
          </button>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-ink/8 pt-5">
          <Button type="submit" disabled={isSubmitting || !isDirty}>
            {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
            Save sign-in details
          </Button>
          {isDirty && (
            <Button type="button" variant="ghost" onClick={() => form.reset()} disabled={isSubmitting}>
              Cancel
            </Button>
          )}
        </div>
      </form>
    </Section>
  );
}

function FormSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      {[3, 2, 1].map((rows, i) => (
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
