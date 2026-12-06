"use client";

import { ImagePlus, Images, Trash2, Upload } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ImageInput } from "@/lib/validation/common";
import { type MediaFolderName, UPLOAD_RULES } from "@/lib/validation/media";
import { cn } from "@/lib/utils";

import { Field } from "../form";
import { formatBytes } from "../format";
import { Preview } from "../thumb";
import { MediaPicker } from "./media-picker";
import { imageFromMedia, useUploads } from "./upload";
import { DropZone, UploadQueue } from "./upload-ui";

export const FORMATS_HINT = `JPG, PNG, WebP, AVIF or SVG, up to ${formatBytes(UPLOAD_RULES.maxBytes)}.`;

/** File name at the end of an image address, for display. */
export function fileName(url: string) {
  return decodeURIComponent(url.split("?")[0].split("/").pop() ?? url);
}

/** One image with its alt text: upload, choose from the library, replace or remove. */
export function ImageField({
  value,
  onChange,
  folder,
  error,
  altError,
  altRequired = false,
  altHint = "Describe what the image shows, for people using screen readers and for search engines.",
  previewClassName = "aspect-[4/3]",
  onBusyChange,
}: {
  value: ImageInput | null | undefined;
  onChange: (value: ImageInput | null) => void;
  folder: MediaFolderName;
  error?: string;
  altError?: string;
  altRequired?: boolean;
  altHint?: string;
  previewClassName?: string;
  onBusyChange?: (busy: boolean) => void;
}) {
  const [picking, setPicking] = useState(false);
  const uploads = useUploads(folder, (media) => onChange(imageFromMedia(media)));

  useEffect(() => onBusyChange?.(uploads.busy), [uploads.busy, onBusyChange]);

  return (
    <DropZone onFiles={(files) => uploads.start(files.slice(0, 1))}>
      {(openFiles, dragging) => (
        <div className="space-y-4">
          {value ? (
            <div className="grid gap-5 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
              <div className="relative">
                <Preview
                  src={value.url}
                  alt={value.alt ?? ""}
                  width={480}
                  className={cn("w-full rounded-md border border-ink/8", previewClassName)}
                />
                {dragging && <DropHint />}
              </div>
              <div className="min-w-0 space-y-4">
                <div className="text-[0.8125rem] text-graphite">
                  <p className="truncate font-medium text-ink" title={fileName(value.url)}>
                    {fileName(value.url)}
                  </p>
                  {value.width && value.height && (
                    <p className="mt-0.5 tabular">
                      {value.width} × {value.height}px{value.publicId ? " · Cloudinary" : " · shipped with the site"}
                    </p>
                  )}
                </div>
                <Field label="Alt text" required={altRequired} error={altError} hint={altHint}>
                  {(control) => (
                    <Input
                      {...control}
                      value={value.alt ?? ""}
                      maxLength={300}
                      onChange={(e) => onChange({ ...value, alt: e.target.value })}
                      placeholder="e.g. Three social media posts for a bakery's summer menu"
                    />
                  )}
                </Field>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={openFiles} disabled={uploads.busy}>
                    <Upload aria-hidden />
                    Replace
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => setPicking(true)}>
                    <Images aria-hidden />
                    Library
                  </Button>
                  <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)} className="text-signal-deep hover:text-signal-deep">
                    <Trash2 aria-hidden />
                    Remove
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div
              data-invalid={error ? "" : undefined}
              className={cn(
                "flex flex-col items-center justify-center rounded-md border border-dashed px-6 py-10 text-center transition-colors",
                dragging ? "border-ink/50 bg-ink/4" : "border-ink/20",
                error && "border-signal/60",
              )}
            >
              <ImagePlus className="mb-3 size-6 text-graphite" aria-hidden />
              <p className="text-[0.9375rem] font-medium">{dragging ? "Drop to upload" : "Drop an image here"}</p>
              <p className="mt-1 text-[0.8125rem] text-graphite">{FORMATS_HINT}</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Button type="button" onClick={openFiles} disabled={uploads.busy}>
                  <Upload aria-hidden />
                  Upload
                </Button>
                <Button type="button" variant="outline" onClick={() => setPicking(true)}>
                  <Images aria-hidden />
                  Choose from library
                </Button>
              </div>
            </div>
          )}
          {error && <p className="text-[0.8125rem] text-signal-deep">{error}</p>}
          <UploadQueue items={uploads.items} onCancel={uploads.cancel} onDismiss={uploads.dismiss} />
          <MediaPicker
            open={picking}
            onOpenChange={setPicking}
            folder={folder}
            onSelect={([media]) => media && onChange(imageFromMedia(media))}
          />
        </div>
      )}
    </DropZone>
  );
}

function DropHint() {
  return (
    <div className="pointer-events-none absolute inset-0 grid place-items-center rounded-md border-2 border-dashed border-ink/40 bg-sheet/85 text-[0.875rem] font-medium">
      Drop to replace
    </div>
  );
}
