"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";

import type { MediaDTO, UploadSignatureDTO } from "@/lib/admin-types";
import type { ImageInput } from "@/lib/validation/common";
import { type MediaFolderName, UPLOAD_RULES } from "@/lib/validation/media";

import { api, ApiClientError } from "../api";
import { formatBytes } from "../format";

/**
 * Uploads go straight from the browser to Cloudinary with a signature the
 * server issues for one folder; the server then verifies Cloudinary's signed
 * response before recording the image. Nothing is written to this server's
 * disk and the API secret never reaches the browser.
 */

export const ACCEPT = UPLOAD_RULES.mimeTypes.join(",");

/** A reason the file can't be uploaded, or null. */
export function checkFile(file: File): string | null {
  if (!(UPLOAD_RULES.mimeTypes as readonly string[]).includes(file.type)) {
    return `${file.name} isn't a supported image. Use JPG, PNG, WebP, AVIF or SVG.`;
  }
  if (file.size > UPLOAD_RULES.maxBytes) {
    return `${file.name} is ${formatBytes(file.size)}. The limit is ${formatBytes(UPLOAD_RULES.maxBytes)}.`;
  }
  return null;
}

/** Average colour of an image, for the mount behind it while it loads. Undefined for mostly transparent artwork. */
async function averageTone(file: File): Promise<string | undefined> {
  if (file.type === "image/svg+xml" || typeof createImageBitmap !== "function") return undefined;
  try {
    const bitmap = await createImageBitmap(file, { resizeWidth: 16, resizeHeight: 16, resizeQuality: "medium" });
    const canvas = document.createElement("canvas");
    canvas.width = 16;
    canvas.height = 16;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return undefined;
    context.drawImage(bitmap, 0, 0);
    bitmap.close();
    const { data } = context.getImageData(0, 0, 16, 16);
    let r = 0;
    let g = 0;
    let b = 0;
    let weight = 0;
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3] / 255;
      r += data[i] * a;
      g += data[i + 1] * a;
      b += data[i + 2] * a;
      weight += a;
    }
    if (weight < 256 * 0.6) return undefined;
    const hex = (v: number) => Math.round(v / weight).toString(16).padStart(2, "0");
    return `#${hex(r)}${hex(g)}${hex(b)}`;
  } catch {
    return undefined;
  }
}

type CloudinaryResult = {
  public_id: string;
  version: number;
  signature: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
  original_filename?: string;
};

function send(url: string, form: FormData, onProgress: (fraction: number) => void, signal?: AbortSignal) {
  return new Promise<CloudinaryResult>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.responseType = "json";
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    xhr.onload = () => {
      const body = xhr.response as (CloudinaryResult & { error?: { message?: string } }) | null;
      if (xhr.status >= 200 && xhr.status < 300 && body?.public_id) resolve(body);
      else reject(new Error(body?.error?.message ?? "The image service refused the upload."));
    };
    xhr.onerror = () => reject(new Error("The upload was interrupted. Check your connection and try again."));
    xhr.onabort = () => reject(new DOMException("Upload cancelled.", "AbortError"));
    signal?.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(form);
  });
}

/** Upload one image into a dashboard folder and record it in the media library. */
export async function uploadImage(
  file: File,
  folder: MediaFolderName,
  { onProgress = () => {}, signal, alt }: { onProgress?: (fraction: number) => void; signal?: AbortSignal; alt?: string } = {},
): Promise<MediaDTO> {
  const problem = checkFile(file);
  if (problem) throw new Error(problem);

  const tone = averageTone(file);
  const { data: signature } = await api.post<UploadSignatureDTO>("/api/upload/signature", { folder });

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", signature.apiKey);
  form.append("timestamp", String(signature.timestamp));
  form.append("signature", signature.signature);
  form.append("folder", signature.folder);
  form.append("allowed_formats", signature.allowedFormats);

  const result = await send(signature.uploadUrl, form, onProgress, signal);
  const averageColour = await tone;
  const { data } = await api.post<MediaDTO>("/api/media", {
    public_id: result.public_id,
    version: result.version,
    signature: result.signature,
    width: result.width,
    height: result.height,
    format: result.format,
    bytes: result.bytes,
    original_filename: result.original_filename ?? file.name.replace(/\.[^.]+$/, ""),
    folder,
    ...(alt && { alt }),
    ...(averageColour && { tone: averageColour }),
  });
  return data;
}

/** An image value for a form, from a media library item. */
export function imageFromMedia(media: MediaDTO): ImageInput {
  return {
    url: media.url,
    publicId: media.publicId,
    alt: media.alt,
    caption: "",
    width: media.width,
    height: media.height,
    ...(media.tone && { tone: media.tone }),
    displayOrder: 0,
  };
}

export type UploadItem = {
  key: string;
  name: string;
  progress: number;
  status: "uploading" | "failed";
  error?: string;
};

/**
 * A queue of uploads with progress, three at a time. Each finished image is
 * handed to onUploaded as soon as it is ready, in the order the files were
 * chosen.
 */
export function useUploads(folder: MediaFolderName, onUploaded: (media: MediaDTO) => void) {
  const [items, setItems] = useState<UploadItem[]>([]);
  const controllers = useRef(new Map<string, AbortController>());
  const callback = useRef(onUploaded);
  useLayoutEffect(() => {
    callback.current = onUploaded;
  });

  const patch = (key: string, change: Partial<UploadItem>) =>
    setItems((current) => current.map((item) => (item.key === key ? { ...item, ...change } : item)));

  const start = useCallback(
    /** Upload into `target`, which defaults to the hook's folder. */
    async (files: File[] | FileList, target: MediaFolderName = folder) => {
      const list = Array.from(files).slice(0, UPLOAD_RULES.maxFiles);
      const queued = list.map((file) => ({ file, key: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}` }));
      const rejected: UploadItem[] = [];
      const accepted = queued.filter(({ file, key }) => {
        const problem = checkFile(file);
        if (problem) rejected.push({ key, name: file.name, progress: 0, status: "failed", error: problem });
        return !problem;
      });
      setItems((current) => [
        ...current,
        ...accepted.map(({ file, key }) => ({ key, name: file.name, progress: 0, status: "uploading" as const })),
        ...rejected,
      ]);

      const results = new Map<string, MediaDTO>();
      const settled = new Set<string>();
      let delivered = 0;
      const deliver = () => {
        // Hand results over in the chosen order, skipping failures.
        while (delivered < accepted.length && settled.has(accepted[delivered].key)) {
          const media = results.get(accepted[delivered].key);
          if (media) callback.current(media);
          delivered += 1;
        }
      };

      let next = 0;
      const worker = async () => {
        while (next < accepted.length) {
          const { file, key } = accepted[next++];
          const controller = new AbortController();
          controllers.current.set(key, controller);
          try {
            const media = await uploadImage(file, target, {
              signal: controller.signal,
              onProgress: (fraction) => patch(key, { progress: fraction }),
            });
            results.set(key, media);
            setItems((current) => current.filter((item) => item.key !== key));
          } catch (error) {
            const aborted = error instanceof DOMException && error.name === "AbortError";
            if (aborted) setItems((current) => current.filter((item) => item.key !== key));
            else {
              const message = error instanceof ApiClientError || error instanceof Error ? error.message : "Upload failed.";
              patch(key, { status: "failed", error: `${file.name}: ${message}` });
            }
          } finally {
            controllers.current.delete(key);
            settled.add(key);
            deliver();
          }
        }
      };
      await Promise.all(Array.from({ length: Math.min(3, accepted.length) }, worker));
      return rejected.length === 0;
    },
    [folder],
  );

  const cancel = useCallback((key: string) => controllers.current.get(key)?.abort(), []);
  const dismiss = useCallback((key: string) => setItems((current) => current.filter((item) => item.key !== key)), []);

  return { items, start, cancel, dismiss, busy: items.some((item) => item.status === "uploading") };
}
