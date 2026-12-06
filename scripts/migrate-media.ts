/**
 * Move the portfolio's shipped images (public/images/…) to Cloudinary.
 *
 *   npm run migrate:media -- --dry-run   # list what would move, change nothing
 *   npm run migrate:media                # upload, then point the content at Cloudinary
 *   npm run migrate:media -- --limit=1   # move only the first N images (to try it out)
 *
 * Run after migrate:content. Every image that still points at a web copy in
 * /public/images (project covers and galleries, client logos, and the profile
 * and other images in the site settings) is uploaded once to
 * faisal-portfolio/projects, /clients or /profile, recorded in the media
 * library, and its references are switched to the Cloudinary address. Alt
 * text, captions, tone, size and order are kept as they are. Files are
 * uploaded as they are, without any transformation. On accounts with dynamic
 * folders, each file is also placed in the matching Media Library folder.
 *
 * Safe to run more than once. Each file gets a fixed public ID from its path,
 * so a second run finds it in the library (or on Cloudinary) instead of
 * uploading it again, and only finishes what is left. Nothing in /public is
 * deleted: remove those files only after checking the live site.
 */
import { readFile, stat } from "node:fs/promises";
import path from "node:path";

import { loadEnvConfig } from "@next/env";
import { v2 as cloudinary } from "cloudinary";

import { connectToDatabase, disconnectFromDatabase } from "../src/lib/server/db";
import { cloudinaryConfig, cloudinaryConfigured } from "../src/lib/server/env";
import {
  AdminModel,
  ClientModel,
  type ImageAsset,
  MEDIA_ROOT_FOLDER,
  type MediaFolder,
  MediaModel,
  ProjectModel,
  SiteSettingsModel,
} from "../src/lib/server/models";

const dryRun = process.argv.includes("--dry-run");
const limitArg = process.argv.find((arg) => arg.startsWith("--limit="));
const limit = limitArg ? Number(limitArg.split("=")[1]) : Infinity;
const LOCAL = /^\/images\//;
const PUBLIC_DIR = path.join(process.cwd(), "public");

type Source = { url: string; folder: MediaFolder; alt: string; tone?: string };
type Moved = { url: string; publicId: string };
type UploadResult = {
  public_id: string;
  version: number;
  format: string;
  width: number;
  height: number;
  bytes: number;
  existing?: boolean;
};

/** What every stored image has, whether a project image or a client logo. */
type StoredImage = Pick<ImageAsset, "url" | "publicId" | "alt" | "tone">;

/** A shipped web copy that hasn't moved yet. */
function isLocal<T extends StoredImage>(image: T | null | undefined): image is T {
  return Boolean(image && !image.publicId && LOCAL.test(image.url) && !image.url.includes(".."));
}

/** "/images/work/miraas/miraas-01.webp" in projects → "faisal-portfolio/projects/work-miraas-miraas-01". */
function publicIdFor(url: string, folder: MediaFolder) {
  const name = url
    .replace(LOCAL, "")
    .replace(/\.[a-z0-9]+$/i, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${MEDIA_ROOT_FOLDER}/${folder}/${name}`;
}

const CLOUDINARY_API = "https://api.cloudinary.com";

/**
 * True when the account uses dynamic folders, where the Media Library folder
 * (asset_folder) is set apart from the public ID; older accounts with fixed
 * folders take the folder from the ID. Asked up to three times: guessing
 * wrong would file every image in the wrong place, so a real account that
 * can't be asked stops the run. A local test stand-in counts as fixed.
 */
async function usesDynamicFolders(): Promise<boolean> {
  const config = cloudinaryConfig();
  cloudinary.config({ cloud_name: config.cloudName, api_key: config.apiKey, api_secret: config.apiSecret, secure: true, upload_prefix: config.uploadPrefix });
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const result = (await cloudinary.api.config({ settings: true })) as { settings?: { folder_mode?: string } };
      return result.settings?.folder_mode === "dynamic";
    } catch (error) {
      lastError = error;
    }
  }
  if (config.uploadPrefix !== CLOUDINARY_API) return false;
  const reason = (lastError as { error?: { message?: string } })?.error?.message ?? (lastError instanceof Error ? lastError.message : String(lastError));
  throw new Error(`Couldn't ask Cloudinary how this account files folders (${reason}). Nothing was uploaded; run the script again.`);
}

/** Signed upload with a fixed public ID; overwrite=false returns the asset if it is already there. */
async function upload(file: string, publicId: string, dynamicFolders: boolean): Promise<UploadResult> {
  const config = cloudinaryConfig();
  const params: Record<string, string> = { overwrite: "false", public_id: publicId, timestamp: String(Math.floor(Date.now() / 1000)) };
  // "faisal-portfolio/projects/work-miraas-01" goes in the Media Library folder "faisal-portfolio/projects".
  if (dynamicFolders) params.asset_folder = publicId.slice(0, publicId.lastIndexOf("/"));
  const form = new FormData();
  form.set("file", new Blob([await readFile(file)]), path.basename(file));
  for (const [key, value] of Object.entries(params)) form.set(key, value);
  form.set("api_key", config.apiKey);
  form.set("signature", cloudinary.utils.api_sign_request(params, config.apiSecret));

  const response = await fetch(`${config.uploadPrefix}/v1_1/${config.cloudName}/image/upload`, {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(120_000),
  }).catch((error: unknown) => {
    const timedOut = error instanceof DOMException && error.name === "TimeoutError";
    throw new Error(timedOut ? "Cloudinary took too long to answer" : `couldn't reach Cloudinary at ${config.uploadPrefix}`);
  });
  const body = (await response.json().catch(() => null)) as (UploadResult & { error?: { message?: string } }) | null;
  if (!response.ok || !body?.public_id) throw new Error(body?.error?.message ?? `Cloudinary answered ${response.status}`);
  if (body.public_id !== publicId) throw new Error(`Cloudinary stored it as "${body.public_id}" instead of "${publicId}"`);
  return body;
}

async function main() {
  loadEnvConfig(process.cwd());
  if (!cloudinaryConfigured()) {
    throw new Error("Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in .env.local.");
  }
  const config = cloudinaryConfig();
  await connectToDatabase();

  // Everything that still points at a shipped file. The first use of a file decides its folder.
  const [projects, clients, settings] = await Promise.all([
    ProjectModel.find({ $or: [{ "coverImage.url": LOCAL }, { "galleryImages.url": LOCAL }] }).lean(),
    ClientModel.find({ "logo.url": LOCAL }).lean(),
    SiteSettingsModel.findOne({ key: "site" }).lean(),
  ]);
  const sources = new Map<string, Source>();
  const note = (image: StoredImage | null | undefined, folder: MediaFolder) => {
    if (isLocal(image) && !sources.has(image.url)) sources.set(image.url, { url: image.url, folder, alt: image.alt ?? "", tone: image.tone });
  };
  for (const project of projects) [project.coverImage, ...project.galleryImages].forEach((image) => note(image, "projects"));
  for (const client of clients) note(client.logo, "clients");
  if (settings) [settings.profileImage, settings.logo, settings.seoDefaults?.ogImage].forEach((image) => note(image, "profile"));

  if (sources.size === 0) {
    console.log("Every image is already on Cloudinary. Nothing to do.");
    return;
  }

  const missing: string[] = [];
  const pending: (Source & { file: string; bytes: number; publicId: string })[] = [];
  const moved = new Map<string, Moved>();
  for (const source of sources.values()) {
    const publicId = publicIdFor(source.url, source.folder);
    const known = await MediaModel.findOne({ publicId }).select("url").lean();
    if (known) {
      moved.set(source.url, { url: known.url, publicId });
      continue;
    }
    const file = path.join(PUBLIC_DIR, ...source.url.split("/"));
    const info = await stat(file).catch(() => null);
    if (!info?.isFile()) missing.push(source.url);
    else pending.push({ ...source, file, bytes: info.size, publicId });
  }

  const megabytes = (pending.reduce((sum, p) => sum + p.bytes, 0) / 1024 / 1024).toFixed(1);
  const dynamicFolders = await usesDynamicFolders();
  console.log(`Images still served from /public: ${sources.size}`);
  console.log(`  already in the media library: ${moved.size}`);
  console.log(`  to upload: ${pending.length} (${megabytes} MB) to ${config.cloudName}/${MEDIA_ROOT_FOLDER}`);
  console.log(`  folders: ${dynamicFolders ? "dynamic (each file is filed in its Media Library folder)" : "fixed (the public ID sets the folder)"}`);
  if (Number.isFinite(limit) && !dryRun) {
    pending.splice(Math.max(0, limit));
    console.log(`  --limit: uploading the first ${pending.length} only`);
  }
  if (missing.length) console.log(`  missing on disk, left as they are: ${missing.length}\n    ${missing.join("\n    ")}`);
  if (dryRun) {
    for (const p of pending.slice(0, 10)) console.log(`    ${p.url} → ${p.publicId}`);
    if (pending.length > 10) console.log(`    … and ${pending.length - 10} more`);
    console.log("\nDry run: nothing was uploaded or changed.");
    return;
  }

  // Upload, three at a time, recording each file in the library as it lands.
  const admin = await AdminModel.findOne().select("_id").lean();
  const failed: string[] = [];
  let uploaded = 0;
  let found = 0;
  let next = 0;
  const worker = async () => {
    while (next < pending.length) {
      const item = pending[next++];
      try {
        const result = await upload(item.file, item.publicId, dynamicFolders);
        const url = `${config.deliveryPrefix}/${config.cloudName}/image/upload/v${result.version}/${result.public_id}.${result.format}`;
        await MediaModel.updateOne(
          { publicId: result.public_id },
          {
            $setOnInsert: {
              url,
              folder: item.folder,
              format: result.format,
              width: result.width,
              height: result.height,
              bytes: result.bytes,
              originalFilename: path.basename(item.url).replace(/\.[^.]+$/, ""),
              ...(item.alt && { alt: item.alt.slice(0, 300) }),
              ...(item.tone && { tone: item.tone }),
              uploadedBy: admin?._id ?? null,
            },
          },
          { upsert: true },
        );
        const stored = await MediaModel.findOne({ publicId: result.public_id }).select("url").lean();
        moved.set(item.url, { url: stored!.url, publicId: result.public_id });
        if (result.existing) found++;
        else uploaded++;
        const done = uploaded + found;
        if (process.stdout.isTTY) process.stdout.write(`\r  ${done} of ${pending.length} done`);
        else if (done % 20 === 0 || done === pending.length) console.log(`  ${done} of ${pending.length} done`);
      } catch (error) {
        failed.push(`${item.url}: ${error instanceof Error ? error.message : error}`);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(3, pending.length) }, worker));
  if (pending.length && process.stdout.isTTY) process.stdout.write("\n");

  // Point the content at Cloudinary. Everything else about each image stays as it was.
  const swap = <T extends StoredImage>(image: T | null | undefined): T | null | undefined => {
    const target = isLocal(image) ? moved.get(image.url) : undefined;
    return target ? { ...image!, url: target.url, publicId: target.publicId } : image;
  };
  const changed = (before: unknown, after: unknown) => JSON.stringify(before) !== JSON.stringify(after);
  const updates = { projects: 0, clients: 0, settings: 0 };

  for (const project of projects) {
    const coverImage = swap(project.coverImage) ?? null;
    const galleryImages = project.galleryImages.map((image) => swap(image)!);
    if (!changed([project.coverImage, project.galleryImages], [coverImage, galleryImages])) continue;
    await ProjectModel.updateOne({ _id: project._id }, { $set: { coverImage, galleryImages } });
    updates.projects++;
  }
  for (const client of clients) {
    const logo = swap(client.logo) ?? null;
    if (!changed(client.logo, logo)) continue;
    await ClientModel.updateOne({ _id: client._id }, { $set: { logo } });
    updates.clients++;
  }
  if (settings) {
    const profileImage = swap(settings.profileImage) ?? null;
    const logo = swap(settings.logo) ?? null;
    const ogImage = swap(settings.seoDefaults?.ogImage) ?? null;
    if (changed([settings.profileImage, settings.logo, settings.seoDefaults?.ogImage], [profileImage, logo, ogImage])) {
      await SiteSettingsModel.updateOne({ _id: settings._id }, { $set: { profileImage, logo, "seoDefaults.ogImage": ogImage } });
      updates.settings++;
    }
  }

  console.log(`\nUploaded ${uploaded}, already on Cloudinary ${found}, failed ${failed.length}.`);
  console.log(`Now on Cloudinary: ${updates.projects} projects, ${updates.clients} client logos, ${updates.settings ? "site settings" : "no settings changes"}.`);
  if (failed.length) {
    console.log(`\nThese stay on /public for now; run the script again to retry:\n  ${failed.join("\n  ")}`);
    process.exitCode = 1;
  }
  if (missing.length) {
    console.log(`\n${missing.length} referenced file(s) are missing from public/ and still point there. Replace them in the dashboard:\n  ${missing.join("\n  ")}`);
    process.exitCode = 1;
  }
  console.log("\nThe files in public/images were left in place. Delete them only after checking the live site.");
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => disconnectFromDatabase());
