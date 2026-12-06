"use client";

import { ImagePlus, Images, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ImageInput } from "@/lib/validation/common";
import { cn } from "@/lib/utils";

import { FORMATS_HINT, fileName } from "../media/image-field";
import { MediaPicker } from "../media/media-picker";
import { imageFromMedia, useUploads } from "../media/upload";
import { DropZone, UploadQueue } from "../media/upload-ui";
import { ReorderList } from "../reorder-list";
import { Thumb } from "../thumb";

export type GalleryErrors = { root?: string; items: Record<number, { alt?: string; caption?: string } | undefined> };

/**
 * Every piece shown on the project page, in order. Images are uploaded or
 * chosen from the library, reordered by dragging or with the arrows, and
 * each carries its own alt text and an optional caption.
 */
export function GalleryEditor({
  images,
  onChange,
  errors,
  coverUrl,
  onUseAsCover,
  onBusyChange,
}: {
  images: ImageInput[];
  onChange: (images: ImageInput[]) => void;
  errors: GalleryErrors;
  coverUrl?: string;
  onUseAsCover: (image: ImageInput) => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const [picking, setPicking] = useState(false);

  // Uploads finish one by one, sometimes several in the same tick; always append to the newest list.
  const latest = useRef(images);
  useEffect(() => {
    latest.current = images;
  });
  const uploads = useUploads("projects", (media) => {
    const next = appendUnique(latest.current, [imageFromMedia(media)]);
    latest.current = next;
    onChange(next);
  });

  useEffect(() => onBusyChange?.(uploads.busy), [uploads.busy, onBusyChange]);

  const update = (index: number, change: Partial<ImageInput>) =>
    onChange(images.map((img, i) => (i === index ? { ...img, ...change } : img)));

  return (
    <DropZone multiple onFiles={(files) => uploads.start(files)}>
      {(openFiles, dragging) => (
        <div className="relative space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[0.875rem] text-graphite">
              {images.length === 0 ? "No images yet." : `${images.length} image${images.length === 1 ? "" : "s"}, shown in this order.`}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" onClick={openFiles}>
                <Upload aria-hidden />
                Upload images
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => setPicking(true)}>
                <Images aria-hidden />
                Library
              </Button>
            </div>
          </div>

          {errors.root && (
            <p className="text-[0.8125rem] text-signal-deep" role="alert">
              {errors.root}
            </p>
          )}

          {images.length === 0 ? (
            <button
              type="button"
              onClick={openFiles}
              className={cn(
                "flex w-full flex-col items-center justify-center rounded-md border border-dashed px-6 py-10 text-center transition-colors hover:border-ink/40",
                dragging ? "border-ink/50 bg-ink/4" : "border-ink/20",
              )}
            >
              <ImagePlus className="mb-3 size-6 text-graphite" aria-hidden />
              <span className="text-[0.9375rem] font-medium">Drop images here, or choose files</span>
              <span className="mt-1 text-[0.8125rem] text-graphite">{FORMATS_HINT} Up to 20 at a time.</span>
            </button>
          ) : (
            <div className="overflow-hidden rounded-md border border-ink/10">
              <ReorderList
                items={images}
                getId={(img) => img.url}
                label={(img) => img.alt || fileName(img.url)}
                onChange={onChange}
                renderItem={(image, index) => (
                  <div className="flex min-w-0 flex-col gap-3 py-0.5 md:flex-row md:items-start">
                    <div className="flex min-w-0 items-center gap-3 md:block md:shrink-0">
                      <Thumb src={image.url} alt="" size={64} fit="contain" className="border border-ink/8" />
                      <div className="min-w-0 md:hidden">
                        <RowMeta image={image} isCover={image.url === coverUrl} />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="hidden md:block">
                        <RowMeta image={image} isCover={image.url === coverUrl} />
                      </div>
                      <div className="grid gap-2 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
                        <div className="min-w-0">
                          <Input
                            value={image.alt ?? ""}
                            maxLength={300}
                            onChange={(e) => update(index, { alt: e.target.value })}
                            placeholder="Alt text: what the image shows"
                            aria-label={`Alt text for image ${index + 1}`}
                            aria-invalid={errors.items[index]?.alt ? true : undefined}
                            className="h-9"
                          />
                          {errors.items[index]?.alt && (
                            <p className="mt-1 text-[0.8125rem] text-signal-deep">{errors.items[index]?.alt}</p>
                          )}
                        </div>
                        <Input
                          value={image.caption ?? ""}
                          maxLength={300}
                          onChange={(e) => update(index, { caption: e.target.value })}
                          placeholder="Caption (optional)"
                          aria-label={`Caption for image ${index + 1}`}
                          className="h-9"
                        />
                      </div>
                      <div className="flex gap-4 text-[0.8125rem]">
                        {image.url !== coverUrl && (
                          <button
                            type="button"
                            onClick={() => onUseAsCover(image)}
                            className="text-graphite underline-offset-4 hover:text-ink hover:underline"
                          >
                            Use as cover
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onChange(images.filter((_, i) => i !== index))}
                          className="text-signal-deep underline-offset-4 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              />
            </div>
          )}

          <UploadQueue items={uploads.items} onCancel={uploads.cancel} onDismiss={uploads.dismiss} />

          {dragging && images.length > 0 && (
            <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center rounded-md border-2 border-dashed border-ink/40 bg-sheet/85 text-[0.9375rem] font-medium">
              Drop to add to the gallery
            </div>
          )}

          <MediaPicker
            open={picking}
            onOpenChange={setPicking}
            folder="projects"
            multiple
            exclude={images.map((img) => img.url)}
            title="Add images from the library"
            onSelect={(media) => onChange(appendUnique(images, media.map(imageFromMedia)))}
          />
        </div>
      )}
    </DropZone>
  );
}

function RowMeta({ image, isCover }: { image: ImageInput; isCover: boolean }) {
  return (
    <p className="flex min-w-0 items-center gap-2 text-[0.8125rem] text-graphite">
      <span className="truncate" title={fileName(image.url)}>
        {fileName(image.url)}
      </span>
      {image.width && image.height && (
        <span className="hidden shrink-0 tabular sm:inline">
          {image.width} × {image.height}
        </span>
      )}
      {isCover && <span className="shrink-0 rounded bg-ink px-1.5 py-px text-[0.6875rem] font-medium text-paper">Cover</span>}
    </p>
  );
}

function appendUnique(current: ImageInput[], added: ImageInput[]) {
  const seen = new Set(current.map((img) => img.url));
  return [...current, ...added.filter((img) => !seen.has(img.url) && seen.add(img.url))];
}
