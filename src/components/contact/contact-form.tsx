"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Check, Loader2 } from "lucide-react";
import { useState } from "react";
import { type FieldPath, useForm } from "react-hook-form";

import { ease } from "@/constants/motion";
import type { ApiResponse } from "@/lib/api-types";
import { cn } from "@/lib/utils";
import { type ContactInput, contactSchema } from "@/lib/validation/contact";

const FIELDS = [
  { name: "name", label: "Your name", type: "text", autoComplete: "name" },
  { name: "email", label: "Email", type: "email", autoComplete: "email" },
] as const;

/**
 * The contact form: name, email and message on hairlines that ink in on
 * focus. Errors sit under their field; on success the form gives way to a
 * thank-you note. Messages land in the dashboard's inbox.
 */
export function ContactForm() {
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactInput>({ resolver: zodResolver(contactSchema), mode: "onBlur" });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    let json: ApiResponse<null> | null = null;
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      json = (await response.json().catch(() => null)) as ApiResponse<null> | null;
    } catch {
      setFormError("Could not reach the server. Check your connection and try again.");
      return;
    }
    if (json?.success) {
      reset();
      setSent(true);
      return;
    }
    const fieldErrors = json && !json.success ? json.errors : undefined;
    for (const [path, message] of Object.entries(fieldErrors ?? {})) {
      if (path in contactSchema.shape) setError(path as FieldPath<ContactInput>, { type: "server", message });
    }
    setFormError(json?.message ?? "Something went wrong. Please try again.");
  });

  return (
    <AnimatePresence mode="wait" initial={false}>
      {sent ? (
        <motion.div
          key="sent"
          role="status"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8, ease: ease.outExpo }}
          className="border-t border-ink py-[clamp(2.5rem,5vw,4rem)]"
        >
          <span className="grid size-14 place-items-center rounded-full bg-signal text-ink">
            <Check aria-hidden className="size-6" />
          </span>
          <p className="mt-6 font-wide text-[clamp(1.5rem,3vw,2.5rem)] leading-[1.02] font-extrabold tracking-[-0.025em] uppercase">
            Thank you.
          </p>
          <p className="mt-3 max-w-[40ch] text-lead text-graphite">Your message is in. I’ll reply by email soon.</p>
          <button
            type="button"
            onClick={() => setSent(false)}
            className="mt-6 text-[0.9375rem] font-medium underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
          >
            Send another message
          </button>
        </motion.div>
      ) : (
        <motion.form
          key="form"
          noValidate
          onSubmit={onSubmit}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.5, ease: ease.outExpo }}
          className="grid gap-x-[clamp(1.5rem,3vw,3rem)] md:grid-cols-2"
          aria-describedby={formError ? "contact-form-error" : undefined}
        >
          {FIELDS.map((field) => (
            <Field
              key={field.name}
              id={`contact-${field.name}`}
              label={field.label}
              error={errors[field.name]?.message}
            >
              {(props) => (
                <input {...props} type={field.type} autoComplete={field.autoComplete} {...register(field.name)} />
              )}
            </Field>
          ))}

          <Field
            id="contact-message"
            label="Tell me about the project"
            error={errors.message?.message}
            className="md:col-span-2"
          >
            {(props) => (
              <textarea {...props} rows={5} {...register("message")} className={cn(props.className, "resize-none")} />
            )}
          </Field>

          {/* Honeypot: off screen and out of the tab order; people never see it. */}
          <div aria-hidden className="absolute -left-[9999px] size-px overflow-hidden">
            <label htmlFor="contact-website">Website</label>
            <input id="contact-website" tabIndex={-1} autoComplete="off" {...register("website")} />
          </div>

          <div className="mt-[clamp(2rem,4vw,3rem)] flex flex-wrap items-center justify-between gap-6 md:col-span-2">
            <p className="max-w-[44ch] text-[0.875rem] text-graphite">Your details are used only to reply to you.</p>
            <button
              type="submit"
              disabled={isSubmitting}
              className="group inline-flex h-14 items-center gap-3 rounded-full bg-ink pr-2 pl-7 text-[0.9375rem] font-medium text-paper transition-colors duration-500 ease-out-expo hover:bg-signal hover:text-ink disabled:opacity-60"
            >
              {isSubmitting ? "Sending…" : "Send message"}
              <span className="grid size-10 place-items-center rounded-full bg-paper text-ink">
                {isSubmitting ? (
                  <Loader2 aria-hidden className="size-4 animate-spin" />
                ) : (
                  <ArrowUpRight
                    aria-hidden
                    className="size-4 transition-transform duration-500 ease-out-expo group-hover:rotate-45"
                  />
                )}
              </span>
            </button>
          </div>

          {formError && (
            <p id="contact-form-error" role="alert" className="mt-4 text-[0.9375rem] text-signal-deep md:col-span-2">
              {formError}
            </p>
          )}
        </motion.form>
      )}
    </AnimatePresence>
  );
}

/** A label over a hairline input; the line inks in from the left on focus. */
function Field({
  id,
  label,
  error,
  className,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  className?: string;
  children: (props: {
    id: string;
    className: string;
    "aria-invalid": boolean;
    "aria-describedby"?: string;
  }) => React.ReactNode;
}) {
  return (
    <div className={cn("group/field relative pt-7", className)}>
      <label
        htmlFor={id}
        className="label block text-graphite transition-colors duration-300 group-focus-within/field:text-ink"
      >
        {label}
      </label>
      {children({
        id,
        "aria-invalid": Boolean(error),
        "aria-describedby": error ? `${id}-error` : undefined,
        className:
          "peer mt-2 block w-full border-b border-rule bg-transparent pb-3 text-[clamp(1.0625rem,1.5vw,1.375rem)] outline-none placeholder:text-graphite/50 aria-invalid:border-signal-deep",
      })}
      <span
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-ink transition-transform duration-700 ease-out-expo peer-focus:scale-x-100"
        style={error ? { bottom: "1.75rem" } : undefined}
      />
      {error && (
        <p id={`${id}-error`} className="mt-2 h-5 text-[0.8125rem] text-signal-deep">
          {error}
        </p>
      )}
    </div>
  );
}
