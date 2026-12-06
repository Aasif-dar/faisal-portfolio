import "server-only";

import type { Types } from "mongoose";
import type { z } from "zod";

import type { Paginated } from "@/lib/api-types";
import type { AdminSession } from "@/lib/server/auth";
import type { MediaDTO, MediaUsage } from "@/lib/admin-types";
import { thumbnailUrl } from "@/lib/cloudinary-url";
import { type mediaListQuerySchema, type registerUploadSchema, UPLOAD_RULES } from "@/lib/validation/media";

import { ApiError } from "../api";
import { deliveryUrl, destroyAsset, folderPath, isOwnDeliveryUrl, verifyUploadResponse } from "../cloudinary";
import { connectToDatabase } from "../db";
import { ClientModel, type IMedia, MediaModel, ProjectModel, SiteSettingsModel } from "../models";
import { escapeRegex, iso } from "./serialize";

/* ------------------------------------------------------------------ */
/* References                                                          */
/* ------------------------------------------------------------------ */

/** Where each asset is used: projects (cover or gallery), client logos and site settings. */
export async function findReferences(publicIds: string[]): Promise<Map<string, MediaUsage[]>> {
  const usage = new Map<string, MediaUsage[]>(publicIds.map((id) => [id, []]));
  if (publicIds.length === 0) return usage;
  const add = (id: string | null | undefined, entry: MediaUsage) => {
    if (id && usage.has(id)) usage.get(id)!.push(entry);
  };

  const [projects, clients, settings] = await Promise.all([
    ProjectModel.find({
      $or: [{ "coverImage.publicId": { $in: publicIds } }, { "galleryImages.publicId": { $in: publicIds } }],
    })
      .select("title isPublished coverImage.publicId galleryImages.publicId")
      .lean(),
    ClientModel.find({ "logo.publicId": { $in: publicIds } }).select("name isPublished logo.publicId").lean(),
    SiteSettingsModel.findOne({ key: "site" })
      .select("profileImage.publicId logo.publicId seoDefaults.ogImage.publicId")
      .lean(),
  ]);

  for (const project of projects) {
    const ids = new Set([project.coverImage?.publicId, ...project.galleryImages.map((img) => img.publicId)]);
    for (const id of ids) {
      add(id, { kind: "project", id: String(project._id), label: project.title, published: project.isPublished });
    }
  }
  for (const client of clients) {
    add(client.logo?.publicId, { kind: "client", id: String(client._id), label: `${client.name} logo`, published: client.isPublished });
  }
  if (settings) {
    add(settings.profileImage?.publicId, { kind: "settings", id: null, label: "Profile image", published: true });
    add(settings.logo?.publicId, { kind: "settings", id: null, label: "Site logo", published: true });
    add(settings.seoDefaults?.ogImage?.publicId, { kind: "settings", id: null, label: "Social sharing image", published: true });
  }
  return usage;
}

/** Every public ID referenced anywhere. */
async function referencedIds(): Promise<string[]> {
  const [covers, galleries, logos, settings] = await Promise.all([
    ProjectModel.distinct("coverImage.publicId"),
    ProjectModel.distinct("galleryImages.publicId"),
    ClientModel.distinct("logo.publicId"),
    SiteSettingsModel.findOne({ key: "site" }).select("profileImage.publicId logo.publicId seoDefaults.ogImage.publicId").lean(),
  ]);
  return [
    ...covers,
    ...galleries,
    ...logos,
    settings?.profileImage?.publicId,
    settings?.logo?.publicId,
    settings?.seoDefaults?.ogImage?.publicId,
  ].filter((id): id is string => typeof id === "string" && id.length > 0);
}

/**
 * After an edit or delete: remove assets that are no longer used anywhere,
 * from Cloudinary and the library. References are checked first, so an image
 * shared with another project or a client is kept. Best effort: the edit has
 * already been saved, so failures are logged rather than thrown.
 */
export async function cleanupUnusedAssets(candidates: string[]) {
  const unique = [...new Set(candidates.filter(Boolean))];
  if (unique.length === 0) return;
  const usage = await findReferences(unique);
  for (const publicId of unique) {
    if (usage.get(publicId)?.length) continue;
    try {
      await destroyAsset(publicId);
      await MediaModel.deleteOne({ publicId });
    } catch (error) {
      console.error(`[media] Cleanup failed for ${publicId}`, error);
    }
  }
}

/* ------------------------------------------------------------------ */
/* Library                                                             */
/* ------------------------------------------------------------------ */

function toMediaDTO(doc: IMedia, usage: MediaUsage[] = []): MediaDTO {
  return {
    id: String(doc._id),
    publicId: doc.publicId,
    url: doc.url,
    folder: doc.folder,
    format: doc.format,
    width: doc.width,
    height: doc.height,
    bytes: doc.bytes,
    originalFilename: doc.originalFilename ?? "",
    alt: doc.alt ?? "",
    ...(doc.tone && { tone: doc.tone }),
    createdAt: iso(doc.createdAt)!,
    usage,
  };
}

export async function listMedia(query: z.output<typeof mediaListQuerySchema>): Promise<Paginated<MediaDTO & { thumbUrl: string }>> {
  await connectToDatabase();
  const filter: Record<string, unknown> = {};
  if (query.folder !== "all") filter.folder = query.folder;
  if (query.q) {
    const pattern = new RegExp(escapeRegex(query.q), "i");
    filter.$or = [{ originalFilename: pattern }, { publicId: pattern }, { alt: pattern }];
  }
  if (query.usage !== "all") {
    const used = await referencedIds();
    filter.publicId = query.usage === "used" ? { $in: used } : { $nin: used };
  }

  const [docs, total] = await Promise.all([
    MediaModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((query.page - 1) * query.pageSize)
      .limit(query.pageSize)
      .lean(),
    MediaModel.countDocuments(filter),
  ]);
  const usage = await findReferences(docs.map((d) => d.publicId));
  return {
    items: docs.map((doc) => ({ ...toMediaDTO(doc, usage.get(doc.publicId)), thumbUrl: thumbnailUrl(doc.url) })),
    page: query.page,
    pageSize: query.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  };
}

export async function getMedia(id: string): Promise<MediaDTO> {
  await connectToDatabase();
  const doc = await MediaModel.findById(id).lean();
  if (!doc) throw new ApiError(404, "That file no longer exists.");
  const usage = await findReferences([doc.publicId]);
  return toMediaDTO(doc, usage.get(doc.publicId));
}

/**
 * Record an upload the browser made with a signature from us. The response
 * signature proves Cloudinary produced these values for our account; the
 * public ID must sit in the folder that was signed; the file must be an
 * accepted image under the size limit (otherwise it is deleted again).
 */
export async function registerUpload(input: z.output<typeof registerUploadSchema> & { tone?: string }, admin: AdminSession) {
  if (!verifyUploadResponse(input.public_id, input.version, input.signature)) {
    throw new ApiError(400, "The upload could not be verified. Please try again.");
  }
  if (!input.public_id.startsWith(`${folderPath(input.folder)}/`)) {
    throw new ApiError(400, "The upload went to an unexpected folder.");
  }
  const acceptedFormat = (UPLOAD_RULES.formats as readonly string[]).includes(input.format);
  if (!acceptedFormat || input.bytes > UPLOAD_RULES.maxBytes) {
    await destroyAsset(input.public_id).catch(() => {});
    throw new ApiError(422, acceptedFormat ? "That file is larger than 15 MB." : "That file type is not accepted.");
  }

  await connectToDatabase();
  const url = deliveryUrl(input.public_id, input.version, input.format);
  const doc = await MediaModel.findOneAndUpdate(
    { publicId: input.public_id },
    {
      $set: {
        url,
        folder: input.folder,
        format: input.format,
        width: input.width,
        height: input.height,
        bytes: input.bytes,
        originalFilename: input.original_filename,
        ...(input.alt && { alt: input.alt }),
        ...(input.tone && { tone: input.tone }),
      },
      $setOnInsert: { uploadedBy: admin.id as unknown as Types.ObjectId },
    },
    { upsert: true, returnDocument: "after" },
  ).lean();
  return toMediaDTO(doc!);
}

export async function updateMediaAlt(id: string, alt: string) {
  await connectToDatabase();
  const doc = await MediaModel.findByIdAndUpdate(id, { alt }, { returnDocument: "after" }).lean();
  if (!doc) throw new ApiError(404, "That file no longer exists.");
  const usage = await findReferences([doc.publicId]);
  return toMediaDTO(doc, usage.get(doc.publicId));
}

/** Delete a library asset, refusing while anything still uses it. */
export async function deleteMedia(id: string) {
  await connectToDatabase();
  const doc = await MediaModel.findById(id).lean();
  if (!doc) throw new ApiError(404, "That file no longer exists.");
  const usage = (await findReferences([doc.publicId])).get(doc.publicId) ?? [];
  if (usage.length > 0) {
    const where = usage.map((u) => u.label).join(", ");
    throw new ApiError(409, `This image is still used by: ${where}. Replace or remove it there first.`);
  }
  await destroyAsset(doc.publicId);
  await MediaModel.deleteOne({ _id: doc._id });
}

/**
 * Images may only come from this account's Cloudinary uploads or from the
 * web copies shipped in /public/images. Anything else (hotlinked or
 * tracking URLs) is refused.
 */
export function assertAllowedImage(image: { url: string; publicId?: string | null } | null | undefined, field: string) {
  if (!image) return;
  const shipped = image.url.startsWith("/images/") && !image.url.includes("..");
  const uploaded = Boolean(image.publicId) && isOwnDeliveryUrl(image.url);
  if (!shipped && !uploaded) {
    throw new ApiError(422, "Please correct the highlighted fields.", {
      [field]: "Use an image uploaded through the dashboard.",
    });
  }
}

export async function mediaCount() {
  await connectToDatabase();
  return MediaModel.estimatedDocumentCount();
}
