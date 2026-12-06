"use client";

import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ImageOff, Loader2, Search, Upload } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { MediaDTO } from "@/lib/admin-types";
import type { Paginated } from "@/lib/api-types";
import { type MediaFolderName } from "@/lib/validation/media";
import { cn } from "@/lib/utils";

import { api, qs } from "../api";
import { EmptyState, ErrorState } from "../feedback";
import { useDebounced } from "../hooks";
import { DropZone, UploadQueue } from "./upload-ui";
import { useUploads } from "./upload";

type MediaItem = MediaDTO & { thumbUrl: string };

const FOLDERS = [
  { value: "all", label: "All" },
  { value: "projects", label: "Projects" },
  { value: "clients", label: "Clients" },
  { value: "profile", label: "Profile" },
] as const;

/**
 * Choose images already in the Cloudinary library, or upload new ones from
 * here. Images already in use by the form can be excluded.
 */
export function MediaPicker({
  open,
  onOpenChange,
  folder,
  multiple = false,
  exclude = [],
  title = "Choose from the library",
  onSelect,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  folder: MediaFolderName;
  multiple?: boolean;
  exclude?: string[];
  title?: string;
  onSelect: (media: MediaDTO[]) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[min(52rem,calc(100svh-2rem))] flex-col gap-0 overflow-hidden rounded-lg bg-sheet p-0 sm:max-w-4xl">
        {open && (
          <PickerBody folder={folder} multiple={multiple} exclude={exclude} title={title} onSelect={onSelect} onClose={() => onOpenChange(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function PickerBody({
  folder,
  multiple,
  exclude,
  title,
  onSelect,
  onClose,
}: {
  folder: MediaFolderName;
  multiple: boolean;
  exclude: string[];
  title: string;
  onSelect: (media: MediaDTO[]) => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<(typeof FOLDERS)[number]["value"]>(folder);
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim());
  const [selected, setSelected] = useState<MediaDTO[]>([]);
  const excluded = new Set(exclude);

  const query = useInfiniteQuery({
    queryKey: ["media", { picker: true, folder: filter, q }],
    queryFn: async ({ pageParam }) =>
      (await api.get<Paginated<MediaItem>>(`/api/media${qs({ folder: filter, q, page: pageParam, pageSize: 48 })}`)).data,
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
  });
  const items = query.data?.pages.flatMap((p) => p.items) ?? [];

  function toggle(media: MediaDTO) {
    setSelected((current) => {
      if (current.some((m) => m.id === media.id)) return current.filter((m) => m.id !== media.id);
      return multiple ? [...current, media] : [media];
    });
  }

  const uploads = useUploads(folder, (media) => {
    queryClient.invalidateQueries({ queryKey: ["media"] });
    setSelected((current) => (multiple ? [...current, media] : [media]));
  });

  return (
    <DropZone onFiles={(files) => uploads.start(files)} multiple={multiple} className="flex min-h-0 flex-1 flex-col">
      {(openFiles, dragging) => (
        <>
          <DialogHeader className="gap-1 border-b border-ink/8 px-5 pt-5 pb-4 md:px-6">
            <DialogTitle className="text-[1.0625rem] font-semibold">{title}</DialogTitle>
            <DialogDescription className="text-[0.875rem] text-graphite">
              {multiple ? "Select one or more images, or drop new files here to upload them." : "Select an image, or drop a new file here to upload it."}
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3 border-b border-ink/8 px-5 py-3 sm:flex-row sm:items-center md:px-6">
            <label className="relative min-w-0 flex-1 sm:max-w-xs">
              <span className="sr-only">Search images</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-graphite" aria-hidden />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by file name or alt text" className="pl-9" />
            </label>
            <div role="radiogroup" aria-label="Folder" className="flex h-10 shrink-0 rounded-lg border border-ink/12 bg-paper/50 p-1">
              {FOLDERS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  role="radio"
                  aria-checked={filter === f.value}
                  onClick={() => setFilter(f.value)}
                  className={cn(
                    "flex-1 rounded-md px-3 text-[0.8125rem] transition-colors",
                    filter === f.value ? "bg-ink text-paper" : "text-graphite hover:text-ink",
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <Button type="button" variant="outline" onClick={openFiles} className="sm:ml-auto">
              <Upload aria-hidden />
              Upload
            </Button>
          </div>

          <div className="relative min-h-0 flex-1 overflow-y-auto px-5 py-4 md:px-6">
            <UploadQueue items={uploads.items} onCancel={uploads.cancel} onDismiss={uploads.dismiss} className="mb-4" />
            {query.isPending ? (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
                {Array.from({ length: 12 }, (_, i) => (
                  <div key={i} className="aspect-square animate-pulse rounded-md bg-ink/6" />
                ))}
              </div>
            ) : query.isError ? (
              <ErrorState message={query.error.message} onRetry={() => query.refetch()} />
            ) : items.length === 0 ? (
              <EmptyState
                icon={ImageOff}
                title={q ? "No images match" : "The library is empty"}
                description={q ? "Try another search or folder." : "Uploaded images appear here, ready to reuse."}
                action={
                  <Button type="button" variant="outline" onClick={openFiles}>
                    Upload images
                  </Button>
                }
              />
            ) : (
              <>
                <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
                  {items.map((media) => {
                    const index = selected.findIndex((m) => m.id === media.id);
                    const inUse = excluded.has(media.url);
                    return (
                      <li key={media.id}>
                        <button
                          type="button"
                          disabled={inUse}
                          onClick={() => toggle(media)}
                          aria-pressed={index !== -1}
                          title={inUse ? "Already in this project" : media.originalFilename}
                          className={cn(
                            "group relative block aspect-square w-full overflow-hidden rounded-md bg-paper-deep outline-offset-2 transition-shadow",
                            index !== -1 ? "ring-2 ring-ink ring-offset-2 ring-offset-sheet" : "hover:ring-1 hover:ring-ink/30",
                            inUse && "cursor-not-allowed opacity-40",
                          )}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary already resizes this thumbnail. */}
                          <img src={media.thumbUrl} alt={media.alt || media.originalFilename} loading="lazy" className="size-full object-contain p-1.5" />
                          {index !== -1 && (
                            <span className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full bg-ink text-[0.75rem] font-medium text-paper">
                              {multiple ? index + 1 : <Check className="size-3.5" aria-hidden />}
                            </span>
                          )}
                          <span className="sr-only">{media.alt || media.originalFilename}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {query.hasNextPage && (
                  <div className="mt-5 flex justify-center">
                    <Button type="button" variant="outline" onClick={() => query.fetchNextPage()} disabled={query.isFetchingNextPage}>
                      {query.isFetchingNextPage && <Loader2 className="animate-spin" aria-hidden />}
                      Load more
                    </Button>
                  </div>
                )}
              </>
            )}

            {dragging && (
              <div className="pointer-events-none absolute inset-3 grid place-items-center rounded-lg border-2 border-dashed border-ink/40 bg-sheet/90 text-[0.9375rem] font-medium">
                Drop to upload
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-ink/8 bg-paper/60 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between md:px-6">
            <p className="text-[0.875rem] text-graphite" aria-live="polite">
              {selected.length === 0 ? "Nothing selected" : `${selected.length} selected`}
            </p>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={onClose} className="flex-1 sm:flex-none">
                Cancel
              </Button>
              <Button
                type="button"
                disabled={selected.length === 0 || uploads.busy}
                onClick={() => {
                  onSelect(selected);
                  onClose();
                }}
                className="flex-1 sm:flex-none"
              >
                {multiple && selected.length > 1 ? `Add ${selected.length} images` : "Use image"}
              </Button>
            </div>
          </div>
        </>
      )}
    </DropZone>
  );
}
