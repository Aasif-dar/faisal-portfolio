"use client";

import { X } from "lucide-react";
import { type KeyboardEvent, type ReactNode, useId, useState } from "react";
import type { FieldPath, FieldValues, UseFormSetError } from "react-hook-form";

import { cn } from "@/lib/utils";

import { ApiClientError } from "./api";

/**
 * Put the server's field errors ({ "socialLinks.1.url": "…" }) on the form's
 * fields. `rename` maps a server path to the field that shows it, or null to
 * skip it. Returns whether any field got an error.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  rename: (path: string) => string | null = (path) => path,
) {
  if (!(error instanceof ApiClientError) || !error.errors) return false;
  let applied = false;
  for (const [path, message] of Object.entries(error.errors)) {
    const field = path === "_" ? null : rename(path);
    if (!field) continue;
    setError(field as FieldPath<T>, { type: "server", message });
    applied = true;
  }
  return applied;
}

/** Bring the first field with an error into view and focus it. */
export function revealFirstError() {
  requestAnimationFrame(() => {
    const field = document.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid]');
    field?.scrollIntoView({ block: "center", behavior: "smooth" });
    field?.focus({ preventScroll: true });
  });
}

type ControlProps = { id: string; "aria-describedby"?: string; "aria-invalid"?: true; "aria-required"?: true };

/** A labelled control with optional help text, a character count and an error tied to it. */
export function Field({
  label,
  hint,
  error,
  required,
  optional,
  count,
  className,
  children,
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  optional?: boolean;
  count?: { value: number; max: number };
  className?: string;
  children: (props: ControlProps) => ReactNode;
}) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("min-w-0", className)}>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[0.875rem] font-medium">
          {label}
          {required && (
            <span className="text-signal-deep" aria-hidden>
              {" "}
              *
            </span>
          )}
          {optional && <span className="font-normal text-graphite"> (optional)</span>}
        </label>
        {count && (
          <span className={cn("text-[0.75rem] tabular", count.value > count.max ? "text-signal-deep" : "text-graphite")} aria-hidden>
            {count.value}/{count.max}
          </span>
        )}
      </div>
      {children({
        id,
        "aria-describedby": describedBy,
        ...(error && { "aria-invalid": true as const }),
        ...(required && { "aria-required": true as const }),
      })}
      {error && (
        <p id={errorId} className="mt-1.5 text-[0.8125rem] text-signal-deep">
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className="mt-1.5 text-[0.8125rem] leading-relaxed text-graphite">
          {hint}
        </p>
      )}
    </div>
  );
}

/** Short values typed one at a time: Enter or comma adds, Backspace on an empty field removes the last. */
export function TagInput({
  value,
  onChange,
  placeholder,
  max = 20,
  ...control
}: ControlProps & { value: string[]; onChange: (value: string[]) => void; placeholder?: string; max?: number }) {
  const [draft, setDraft] = useState("");

  function add(text: string) {
    const items = text
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const next = [...value];
    for (const item of items) {
      if (next.length >= max) break;
      if (!next.some((v) => v.toLowerCase() === item.toLowerCase())) next.push(item.slice(0, 60));
    }
    if (next.length !== value.length) onChange(next);
    setDraft("");
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      if (draft.trim()) add(draft);
    } else if (event.key === "Backspace" && !draft && value.length) {
      onChange(value.slice(0, -1));
    }
  }

  return (
    <div
      className={cn(
        "flex min-h-10 flex-wrap items-center gap-1.5 rounded-lg border border-input bg-sheet px-2 py-1.5 transition-colors focus-within:border-ink/55 focus-within:ring-3 focus-within:ring-ink/8",
        control["aria-invalid"] && "border-destructive",
      )}
    >
      {value.map((item) => (
        <span key={item} className="inline-flex h-7 items-center gap-1 rounded-md bg-ink/6 pr-1 pl-2.5 text-[0.8125rem]">
          {item}
          <button
            type="button"
            onClick={() => onChange(value.filter((v) => v !== item))}
            className="grid size-5 place-items-center rounded text-graphite hover:bg-ink/10 hover:text-ink"
            aria-label={`Remove ${item}`}
          >
            <X className="size-3.5" aria-hidden />
          </button>
        </span>
      ))}
      <input
        {...control}
        value={draft}
        onChange={(e) => (e.target.value.includes(",") ? add(e.target.value) : setDraft(e.target.value))}
        onKeyDown={onKeyDown}
        onBlur={() => draft.trim() && add(draft)}
        placeholder={value.length ? "" : placeholder}
        disabled={value.length >= max}
        className="h-7 min-w-32 flex-1 bg-transparent px-1 text-base outline-none placeholder:text-muted-foreground md:text-sm"
      />
    </div>
  );
}

/** An on/off setting with its explanation, as a row. */
export function SwitchRow({
  label,
  description,
  control,
  className,
}: {
  label: ReactNode;
  description?: ReactNode;
  control: (props: { "aria-labelledby": string; "aria-describedby"?: string }) => ReactNode;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <div className="min-w-0">
        <div id={`${id}-label`} className="text-[0.9375rem] font-medium">
          {label}
        </div>
        {description && (
          <div id={`${id}-description`} className="mt-0.5 text-[0.8125rem] leading-relaxed text-graphite">
            {description}
          </div>
        )}
      </div>
      <div className="pt-0.5">
        {control({ "aria-labelledby": `${id}-label`, ...(description && { "aria-describedby": `${id}-description` }) })}
      </div>
    </div>
  );
}
