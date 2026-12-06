"use client";

import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Copy, ExternalLink, ImageOff, Loader2, Search, Trash2, Upload } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import type { MediaDTO, MediaUsage } from "@/lib/admin-types";
import type { Paginated } from "@/lib/api-types";
import { cn } from "@/lib/utils";
import type { MediaFolderName } from "@/lib/validation/media";

import { api, qs } from "../api";
import { ConfirmDialog } from "../confirm-dialog";
import { EmptyState, ErrorState, StatusBadge } from "../feedback";
import { formatBytes, formatDate } from "../format";
import { useDebounced } from "../hooks";
import { PageHeader } from "../page-header";
import { Preview } from "../thumb";
import { useUploads } from "./upload";
import { DropZone, UploadQueue } from "./upload-ui";

type MediaItem = MediaDTO & { thumbUrl: string };
type FolderFilter = "all" | MediaFolderName;
type UsageFilter = "all" | "used" | "unused";

const FOLDERS: { value: FolderFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "projects", label: "Projects" },
  { value: "clients", label: "Clients" },
  { value: "profile", label: "Profile" },
];
const USAGE: { value: UsageFilter; label: string }[] = [
  { value: "all", label: "Any use" },
  { value: "used", label: "In use" },
  { value: "unused", label: "Unused" },
];
const UPLOAD_TARGETS: { value: MediaFolderName; label: string }[] = [
  { value: "projects", label: "Project images" },
  { value: "clients", label: "Client logos" },
  { value: "profile", label: "Profile images" },
];
const folderLabel = (folder: MediaFolderName) => FOLDERS.find((f) => f.value === folder)!.label;
const PAGE_SIZE = 48;

/** Every image uploaded to Cloudinary: find, upload, inspect, copy and clear out unused ones. */
export function MediaLibrary() {
  const queryClient = useQueryClient();
  const [folder, setFolder] = useState<FolderFilter>("all");
  const [usage, setUsage] = useState<UsageFilter>("all");
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim());
  const [openId, setOpenId] = useState<string | null>(null);
  // Where uploads go: chosen in the Upload menu, or the folder in view. Dropped files go here too.
  const [target, setTarget] = useState<MediaFolderName>("projects");
  const uploaded = useRef(0);

  const query = useInfiniteQuery({
    queryKey: ["media", { library: true, folder, usage, q }],
    queryFn: async ({ pageParam }) =>
      (await api.get<Paginated<MediaItem>>(`/api/media${qs({ folder, usage, q, page: pageParam, pageSize: PAGE_SIZE })}`)).data,
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
    placeholderData: (previous) => previous,
  });
  const totals = useQuery({
    queryKey: ["media", { totals: true }],
    queryFn: async () => {
      const [all, unused] = await Promise.all([
        api.get<Paginated<MediaItem>>("/api/media?pageSize=1"),
        api.get<Paginated<MediaItem>>("/api/media?pageSize=1&usage=unused"),
      ]);
      return { all: all.data.total, unused: unused.data.total };
    },
  });

  const items = query.data?.pages.flatMap((p) => p.items) ?? [];
  const total = query.data?.pages[0]?.total ?? 0;
  const filtered = folder !== "all" || usage !== "all" || Boolean(q);

  // Kept by id, so the panel shows fresh data after the list refetches.
  const [snapshot, setSnapshot] = useState<MediaItem | null>(null);
  const open = openId ? (items.find((m) => m.id === openId) ?? snapshot) : null;

  const uploads = useUploads("projects", () => {
    uploaded.current += 1;
    queryClient.invalidateQueries({ queryKey: ["media"] });
  });

  async function startUploads(files: File[], into: MediaFolderName) {
    const before = uploaded.current;
    await uploads.start(files, into);
    const count = uploaded.current - before;
    if (count) toast.success(`${count} image${count === 1 ? "" : "s"} uploaded to ${folderLabel(into)}.`);
  }

  function showFolder(next: FolderFilter) {
    setFolder(next);
    if (next !== "all") setTarget(next);
  }

  return (
    <DropZone onFiles={(files) => startUploads(files, target)} multiple className="relative">
      {(openFiles, dragging) => (
        <>
          <PageHeader
            title="Media library"
            description={
              totals.data
                ? `${totals.data.all} image${totals.data.all === 1 ? "" : "s"} on Cloudinary · ${totals.data.unused} not used anywhere. Images in use can't be deleted.`
                : "Every image uploaded through the dashboard."
            }
            actions={
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button />}>
                  <Upload aria-hidden />
                  Upload
                  <ChevronDown aria-hidden className="-mr-1 opacity-70" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52 bg-sheet p-1.5">
                  {UPLOAD_TARGETS.map((t) => (
                    <DropdownMenuItem
                      key={t.value}
                      className="h-9 px-2.5"
                      onClick={() => {
                        setTarget(t.value);
                        openFiles();
                      }}
                    >
                      {t.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            }
          />

          <div className="mb-5 flex flex-col gap-3 xl:flex-row xl:items-center">
            <label className="relative min-w-0 flex-1 xl:max-w-xs">
              <span className="sr-only">Search images</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-graphite" aria-hidden />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by file name or alt text" className="pl-9" />
            </label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Segmented label="Folder" options={FOLDERS} value={folder} onChange={showFolder} />
              <Segmented label="Use" options={USAGE} value={usage} onChange={setUsage} />
            </div>
          </div>

          <UploadQueue items={uploads.items} onCancel={uploads.cancel} onDismiss={uploads.dismiss} className="mb-5" />

          {query.isPending ? (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5" aria-busy="true" aria-label="Loading images">
              {Array.from({ length: 10 }, (_, i) => (
                <li key={i} className="aspect-4/5 animate-pulse rounded-lg bg-ink/5" />
              ))}
            </ul>
          ) : query.isError ? (
            <ErrorState message={query.error.message} onRetry={() => query.refetch()} />
          ) : items.length === 0 ? (
            <EmptyState
              icon={ImageOff}
              title={filtered ? "No images match" : "No images yet"}
              description={
                filtered
                  ? "Try another search, folder or filter."
                  : "Images uploaded for projects, clients or the profile appear here. Drop files anywhere on this page to upload them."
              }
              action={
                filtered ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearch("");
                      setFolder("all");
                      setUsage("all");
                    }}
                  >
                    Clear filters
                  </Button>
                ) : (
                  <Button
                    onClick={() => {
                      setTarget("projects");
                      openFiles();
                    }}
                  >
                    Upload images
                  </Button>
                )
              }
            />
          ) : (
            <>
              <p className="mb-3 text-[0.8125rem] text-graphite" aria-live="polite">
                {filtered ? `${total} matching image${total === 1 ? "" : "s"}` : `${total} image${total === 1 ? "" : "s"}, newest first`}
              </p>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
                {items.map((media) => (
                  <li key={media.id}>
                    <Tile
                      media={media}
                      onOpen={() => {
                        setSnapshot(media);
                        setOpenId(media.id);
                      }}
                    />
                  </li>
                ))}
              </ul>
              {query.hasNextPage && (
                <div className="mt-6 flex justify-center">
                  <Button variant="outline" onClick={() => query.fetchNextPage()} disabled={query.isFetchingNextPage}>
                    {query.isFetchingNextPage && <Loader2 className="animate-spin" aria-hidden />}
                    Load more
                  </Button>
                </div>
              )}
            </>
          )}

          {dragging && (
            <div className="pointer-events-none fixed inset-4 z-50 grid place-items-center rounded-xl border-2 border-dashed border-ink/40 bg-paper/90 text-[1rem] font-medium">
              Drop to upload to {folderLabel(target)}
            </div>
          )}

          <MediaDetails
            media={open || null}
            onOpenChange={(next) => !next && setOpenId(null)}
            onDeleted={() => {
              setOpenId(null);
              queryClient.invalidateQueries({ queryKey: ["media"] });
            }}
          />
        </>
      )}
    </DropZone>
  );
}

function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex h-10 shrink-0 rounded-lg border border-ink/12 bg-sheet p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "flex-1 rounded-md px-3 text-[0.8125rem] whitespace-nowrap transition-colors sm:px-3.5",
            value === o.value ? "bg-ink text-paper" : "text-graphite hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Tile({ media, onOpen }: { media: MediaItem; onOpen: () => void }) {
  const used = media.usage.length;
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group block w-full overflow-hidden rounded-lg border border-ink/10 bg-sheet text-left transition-colors hover:border-ink/25"
    >
      <span className="relative block aspect-square bg-paper-deep">
        {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary already resizes this thumbnail. */}
        <img src={media.thumbUrl} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-contain p-[10%]" />
        <span className="absolute top-2 left-2">
          <StatusBadge tone={used ? "live" : "muted"}>{used ? `Used ${used}×` : "Unused"}</StatusBadge>
        </span>
      </span>
      <span className="block border-t border-ink/8 px-3 py-2.5">
        <span className="block truncate text-[0.875rem] font-medium">{media.originalFilename || media.publicId.split("/").pop()}</span>
        <span className="mt-0.5 block truncate text-[0.75rem] text-graphite tabular">
          {media.width}×{media.height} · {formatBytes(media.bytes)} · {media.format.toUpperCase()}
        </span>
      </span>
    </button>
  );
}

/** Where a use of the image is edited. */
function usageHref(use: MediaUsage) {
  if (use.kind === "project" && use.id) return `/admin/projects/${use.id}/edit`;
  if (use.kind === "client") return "/admin/clients";
  return use.label === "Profile image" ? "/admin/profile" : "/admin/settings";
}

function MediaDetails({
  media,
  onOpenChange,
  onDeleted,
}: {
  media: MediaItem | null;
  onOpenChange: (open: boolean) => void;
  onDeleted: () => void;
}) {
  return (
    <Sheet open={Boolean(media)} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="gap-0 bg-paper p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-lg">
        {media && <DetailsBody key={media.id} media={media} onDeleted={onDeleted} />}
      </SheetContent>
    </Sheet>
  );
}

function DetailsBody({ media, onDeleted }: { media: MediaItem; onDeleted: () => void }) {
  const queryClient = useQueryClient();
  const [alt, setAlt] = useState(media.alt);
  const [savingAlt, setSavingAlt] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const name = media.originalFilename || media.publicId.split("/").pop()!;
  const used = media.usage.length;
  const altChanged = alt.trim() !== media.alt;

  async function saveAlt() {
    setSavingAlt(true);
    try {
      const { message } = await api.patch<MediaDTO>(`/api/media/${media.id}`, { alt });
      toast.success(message);
      await queryClient.invalidateQueries({ queryKey: ["media"] });
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setSavingAlt(false);
    }
  }

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(media.url);
      toast.success("Image address copied.");
    } catch {
      toast.error("Couldn't copy. Select the address and copy it instead.");
    }
  }

  async function remove() {
    try {
      const { message } = await api.delete(`/api/media/${media.id}`);
      toast.success(message);
      onDeleted();
    } catch (error) {
      toast.error((error as Error).message);
      queryClient.invalidateQueries({ queryKey: ["media"] });
      throw error;
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-ink/10 px-5 py-4 pr-14 md:px-6">
        <SheetTitle className="truncate text-[1.0625rem] font-semibold">{name}</SheetTitle>
        <SheetDescription className="mt-1 text-[0.875rem] text-graphite">
          {folderLabel(media.folder)} · uploaded {formatDate(media.createdAt)}
        </SheetDescription>
      </div>

      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5 md:px-6">
        <Preview src={media.url} alt={media.alt} width={1000} className="h-64 rounded-md sm:h-80" />

        <div>
          <label htmlFor="media-alt" className="text-[0.875rem] font-medium">
            Alt text
          </label>
          <div className="mt-2 flex gap-2">
            <Input id="media-alt" value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={300} aria-describedby="media-alt-hint" />
            <Button type="button" variant="outline" onClick={saveAlt} disabled={!altChanged || savingAlt} className="shrink-0">
              {savingAlt && <Loader2 className="animate-spin" aria-hidden />}
              Save
            </Button>
          </div>
          <p id="media-alt-hint" className="mt-1.5 text-[0.8125rem] text-graphite">
            The starting alt text when this image is added somewhere new. Places that already use it keep their own.
          </p>
        </div>

        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2.5 text-[0.875rem]">
          <dt className="text-graphite">Dimensions</dt>
          <dd className="tabular">
            {media.width} × {media.height} px
          </dd>
          <dt className="text-graphite">File size</dt>
          <dd className="tabular">{formatBytes(media.bytes)}</dd>
          <dt className="text-graphite">Format</dt>
          <dd className="uppercase">{media.format}</dd>
          <dt className="text-graphite">Folder</dt>
          <dd>{folderLabel(media.folder)}</dd>
          <dt className="text-graphite">Public ID</dt>
          <dd className="font-mono text-[0.8125rem] wrap-anywhere">{media.publicId}</dd>
        </dl>

        <div>
          <label htmlFor="media-url" className="text-[0.875rem] font-medium">
            Address
          </label>
          <div className="mt-2 flex gap-2">
            <Input id="media-url" value={media.url} readOnly onFocus={(e) => e.currentTarget.select()} className="font-mono text-[0.8125rem]" />
            <Button type="button" variant="outline" onClick={copyUrl} className="shrink-0">
              <Copy aria-hidden />
              Copy
            </Button>
          </div>
          <a
            href={media.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-1.5 text-[0.8125rem] text-graphite underline-offset-4 hover:text-ink hover:underline"
          >
            Open the original
            <ExternalLink className="size-3.5" aria-hidden />
          </a>
        </div>

        <div>
          <h3 className="text-[0.875rem] font-medium">Used in</h3>
          {used ? (
            <ul className="mt-2 divide-y divide-ink/8 rounded-md border border-ink/10 bg-sheet">
              {media.usage.map((use, i) => (
                <li key={`${use.kind}-${use.id}-${i}`} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-[0.875rem]">
                  <Link href={usageHref(use)} className="min-w-0 truncate underline-offset-4 hover:underline">
                    {use.label}
                  </Link>
                  {use.kind !== "settings" && (
                    <StatusBadge tone={use.published ? "live" : "draft"}>
                      {use.kind === "client" ? (use.published ? "Shown" : "Hidden") : use.published ? "Published" : "Draft"}
                    </StatusBadge>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 text-[0.875rem] text-graphite">Nothing uses this image.</p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 bg-sheet px-5 py-3.5 md:px-6">
        {used ? (
          <p className="text-[0.8125rem] text-graphite">
            In use, so it can&rsquo;t be deleted. Replace or remove it {used === 1 ? "there" : "in those places"} first.
          </p>
        ) : (
          <Button type="button" variant="outline" onClick={() => setConfirmDelete(true)} className="text-signal-deep">
            <Trash2 aria-hidden />
            Delete image
          </Button>
        )}
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete this image?"
        description={`“${name}” is removed from Cloudinary for good. This can't be undone.`}
        confirmLabel="Delete image"
        onConfirm={remove}
      />
    </div>
  );
}
