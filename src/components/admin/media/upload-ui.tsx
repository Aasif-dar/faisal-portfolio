"use client";

import { AlertCircle, X } from "lucide-react";
import { type DragEvent, type ReactNode, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { ACCEPT, type UploadItem } from "./upload";

/** Uploads in flight and any that failed, with a way to cancel or clear them. */
export function UploadQueue({
  items,
  onCancel,
  onDismiss,
  className,
}: {
  items: UploadItem[];
  onCancel: (key: string) => void;
  onDismiss: (key: string) => void;
  className?: string;
}) {
  if (items.length === 0) return null;
  return (
    <ul className={cn("space-y-2", className)} aria-live="polite">
      {items.map((item) =>
        item.status === "failed" ? (
          <li
            key={item.key}
            role="alert"
            className="flex items-start gap-3 rounded-md border border-signal/30 bg-[#fff6f3] px-3 py-2.5 text-[0.875rem] text-signal-deep"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
            <p className="min-w-0 flex-1 wrap-break-word">{item.error}</p>
            <button
              type="button"
              onClick={() => onDismiss(item.key)}
              className="-m-1 grid size-7 shrink-0 place-items-center rounded hover:bg-signal/10"
              aria-label="Dismiss"
            >
              <X className="size-4" aria-hidden />
            </button>
          </li>
        ) : (
          <li key={item.key} className="flex items-center gap-3 rounded-md border border-ink/10 bg-paper/50 px-3 py-2.5">
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3 text-[0.8125rem]">
                <span className="truncate">{item.name}</span>
                <span className="shrink-0 text-graphite tabular">{Math.round(item.progress * 100)}%</span>
              </div>
              <div
                className="mt-1.5 h-1 overflow-hidden rounded-full bg-ink/8"
                role="progressbar"
                aria-label={`Uploading ${item.name}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(item.progress * 100)}
              >
                <div className="h-full origin-left bg-ink transition-transform duration-200" style={{ transform: `scaleX(${item.progress})` }} />
              </div>
            </div>
            <Button type="button" variant="ghost" size="icon-sm" onClick={() => onCancel(item.key)} aria-label={`Cancel ${item.name}`}>
              <X aria-hidden />
            </Button>
          </li>
        ),
      )}
    </ul>
  );
}

/**
 * An area that takes dropped image files, plus a hidden file input that
 * `children` can open with the provided function.
 */
export function DropZone({
  onFiles,
  multiple = false,
  disabled = false,
  className,
  children,
}: {
  onFiles: (files: File[]) => void;
  multiple?: boolean;
  disabled?: boolean;
  className?: string;
  children: (open: () => void, dragging: boolean) => ReactNode;
}) {
  const [input, setInput] = useState<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const depth = useRef(0);

  const hasFiles = (event: DragEvent) => Array.from(event.dataTransfer.types).includes("Files");

  return (
    <div
      className={cn("relative", className)}
      data-dragging={dragging || undefined}
      onDragEnter={(event) => {
        if (disabled || !hasFiles(event)) return;
        event.preventDefault();
        depth.current += 1;
        setDragging(true);
      }}
      onDragOver={(event) => {
        if (disabled || !hasFiles(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
      }}
      onDragLeave={() => {
        depth.current = Math.max(0, depth.current - 1);
        if (depth.current === 0) setDragging(false);
      }}
      onDrop={(event) => {
        if (disabled || !hasFiles(event)) return;
        event.preventDefault();
        depth.current = 0;
        setDragging(false);
        const files = Array.from(event.dataTransfer.files);
        if (files.length) onFiles(multiple ? files : files.slice(0, 1));
      }}
    >
      <input
        ref={setInput}
        type="file"
        accept={ACCEPT}
        multiple={multiple}
        hidden
        disabled={disabled}
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = "";
          if (files.length) onFiles(files);
        }}
      />
      {children(() => input?.click(), dragging)}
    </div>
  );
}
