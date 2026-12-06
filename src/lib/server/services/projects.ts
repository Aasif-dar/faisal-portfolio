import "server-only";

import { isValidObjectId, type Types } from "mongoose";

import type { ProjectDTO, ProjectListItem } from "@/lib/admin-types";
import type { Paginated } from "@/lib/api-types";
import { TAGS } from "@/lib/cache-tags";
import { type ProjectInput, type ProjectListQuery, projectSchema } from "@/lib/validation/project";

import { ApiError } from "../api";
import { connectToDatabase } from "../db";
import { CategoryModel, ClientModel, type IProject, ProjectModel } from "../models";
import { invalidate } from "../revalidate";
import { assertAllowedImage, cleanupUnusedAssets } from "./media";
import { getSelectedWorkLimit } from "./settings";
import { applyDisplayOrder } from "./ordering";
import { escapeRegex, imageAsset, imageDTO, iso, publicIdsOf, refDTO } from "./serialize";

type Ref = { _id: Types.ObjectId; name: string; slug: string };
type LeanProject = Omit<IProject, "category" | "client"> & { category: Ref | null; client: Ref | null };

const POPULATE = [
  { path: "category", select: "name slug" },
  { path: "client", select: "name slug" },
];

export function toProjectDTO(doc: LeanProject): ProjectDTO {
  return {
    id: String(doc._id),
    title: doc.title,
    slug: doc.slug,
    category: refDTO(doc.category),
    shortDescription: doc.shortDescription ?? "",
    description: doc.description ?? "",
    coverImage: imageDTO(doc.coverImage),
    galleryImages: doc.galleryImages.map((img) => imageDTO(img)!).filter(Boolean),
    client: refDTO(doc.client),
    projectYear: doc.projectYear ?? null,
    projectType: doc.projectType ?? "",
    toolsUsed: doc.toolsUsed ?? [],
    isPublished: doc.isPublished,
    publishedAt: iso(doc.publishedAt),
    isFeatured: doc.isFeatured,
    featuredOrder: doc.featuredOrder ?? 0,
    displayOrder: doc.displayOrder ?? 0,
    seoTitle: doc.seoTitle ?? "",
    seoDescription: doc.seoDescription ?? "",
    createdAt: iso(doc.createdAt)!,
    updatedAt: iso(doc.updatedAt)!,
  };
}

export function toListItem(doc: LeanProject): ProjectListItem {
  const cover = imageDTO(doc.coverImage) ?? imageDTO(doc.galleryImages[0]);
  return {
    id: String(doc._id),
    title: doc.title,
    slug: doc.slug,
    category: refDTO(doc.category),
    client: refDTO(doc.client),
    coverImage: cover,
    isPublished: doc.isPublished,
    isFeatured: doc.isFeatured,
    featuredOrder: doc.featuredOrder ?? 0,
    displayOrder: doc.displayOrder ?? 0,
    projectYear: doc.projectYear ?? null,
    projectType: doc.projectType ?? "",
    updatedAt: iso(doc.updatedAt)!,
    imageCount: doc.galleryImages.length,
  };
}

const SORTS = {
  order: { displayOrder: 1, createdAt: 1 },
  updated: { updatedAt: -1 },
  title: { title: 1 },
  year: { projectYear: -1, displayOrder: 1 },
} as const;

export async function listProjects(query: ProjectListQuery): Promise<Paginated<ProjectListItem>> {
  await connectToDatabase();
  const filter: Record<string, unknown> = {};
  if (query.status !== "all") filter.isPublished = query.status === "published";
  if (query.featured) filter.isFeatured = query.featured === "true";
  if (query.category) filter.category = query.category;
  if (query.client) filter.client = query.client;
  if (query.q) {
    const pattern = new RegExp(escapeRegex(query.q), "i");
    filter.$or = [{ title: pattern }, { slug: pattern }, { projectType: pattern }];
  }

  const [docs, total] = await Promise.all([
    ProjectModel.find(filter)
      .sort(SORTS[query.sort])
      .skip((query.page - 1) * query.pageSize)
      .limit(query.pageSize)
      .populate(POPULATE)
      .lean<LeanProject[]>(),
    ProjectModel.countDocuments(filter),
  ]);

  return {
    items: docs.map(toListItem),
    page: query.page,
    pageSize: query.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  };
}

async function findLean(filter: Record<string, unknown>) {
  return ProjectModel.findOne(filter).populate(POPULATE).lean<LeanProject>();
}

export async function getProject(id: string): Promise<ProjectDTO> {
  if (!isValidObjectId(id)) throw new ApiError(404, "That project no longer exists.");
  await connectToDatabase();
  const doc = await findLean({ _id: id });
  if (!doc) throw new ApiError(404, "That project no longer exists.");
  return toProjectDTO(doc);
}

export async function getProjectBySlug(slug: string, options: { includeDrafts: boolean }): Promise<ProjectDTO | null> {
  await connectToDatabase();
  const doc = await findLean({ slug: slug.toLowerCase(), ...(!options.includeDrafts && { isPublished: true }) });
  return doc ? toProjectDTO(doc) : null;
}

/** A form-shaped copy of a stored project, to merge partial updates into. */
function toInput(doc: ProjectDTO): ProjectInput {
  return {
    title: doc.title,
    slug: doc.slug,
    category: doc.category?.id ?? "",
    shortDescription: doc.shortDescription,
    description: doc.description,
    coverImage: doc.coverImage,
    galleryImages: doc.galleryImages,
    client: doc.client?.id ?? null,
    projectYear: doc.projectYear,
    projectType: doc.projectType,
    toolsUsed: doc.toolsUsed,
    isPublished: doc.isPublished,
    isFeatured: doc.isFeatured,
    displayOrder: doc.displayOrder,
    seoTitle: doc.seoTitle,
    seoDescription: doc.seoDescription,
  };
}

/** Checks that need the database. Throws field errors the editor can show. */
async function assertReferences(input: ProjectInput, excludeId?: string) {
  const errors: Record<string, string> = {};
  const [slugTaken, category, client] = await Promise.all([
    ProjectModel.exists({ slug: input.slug, ...(excludeId && { _id: { $ne: excludeId } }) }),
    CategoryModel.exists({ _id: input.category }),
    input.client ? ClientModel.exists({ _id: input.client }) : Promise.resolve(true),
  ]);
  if (slugTaken) errors.slug = "Another project already uses this slug.";
  if (!category) errors.category = "Choose an existing category.";
  if (!client) errors.client = "Choose an existing client.";
  if (Object.keys(errors).length) throw new ApiError(422, "Please correct the highlighted fields.", errors);

  assertAllowedImage(input.coverImage, "coverImage");
  input.galleryImages.forEach((img, i) => assertAllowedImage(img, `galleryImages.${i}`));
}

async function assertFeaturedRoom(excludeId?: string) {
  const [limit, count] = await Promise.all([
    getSelectedWorkLimit(),
    ProjectModel.countDocuments({ isFeatured: true, ...(excludeId && { _id: { $ne: excludeId } }) }),
  ]);
  if (count >= limit) {
    throw new ApiError(409, `Selected work is full (${limit} of ${limit}). Remove a project there first, or raise the limit.`, {
      isFeatured: "Selected work is full.",
    });
  }
}

async function nextOrder(field: "displayOrder" | "featuredOrder", filter: Record<string, unknown> = {}) {
  const last = await ProjectModel.findOne(filter).sort({ [field]: -1 }).select(field).lean();
  return (last?.[field] ?? 0) + 1;
}

/** Keep Client.associatedProjects in step with Project.client. */
async function moveProjectBetweenClients(projectId: string, from: string | null, to: string | null) {
  if (from === to) return;
  if (from) await ClientModel.updateOne({ _id: from }, { $pull: { associatedProjects: projectId } });
  if (to) await ClientModel.updateOne({ _id: to }, { $addToSet: { associatedProjects: projectId } });
}

function storedFields(input: ProjectInput) {
  return {
    title: input.title,
    slug: input.slug,
    category: input.category,
    shortDescription: input.shortDescription,
    description: input.description,
    coverImage: input.coverImage ? imageAsset(input.coverImage, 0) : null,
    galleryImages: input.galleryImages.map((img, i) => imageAsset(img, i)),
    client: input.client,
    projectYear: input.projectYear,
    projectType: input.projectType,
    toolsUsed: [...new Set(input.toolsUsed)],
    isPublished: input.isPublished,
    isFeatured: input.isFeatured,
    seoTitle: input.seoTitle,
    seoDescription: input.seoDescription,
  };
}

export async function createProject(body: unknown): Promise<ProjectDTO> {
  const input = projectSchema.parse(body);
  await connectToDatabase();
  await assertReferences(input);
  if (input.isFeatured) await assertFeaturedRoom();

  const created = await ProjectModel.create({
    ...storedFields(input),
    displayOrder: input.displayOrder ?? (await nextOrder("displayOrder")),
    featuredOrder: input.isFeatured ? await nextOrder("featuredOrder", { isFeatured: true }) : 0,
    publishedAt: input.isPublished ? new Date() : null,
  });
  await moveProjectBetweenClients(String(created._id), null, input.client);

  invalidate(TAGS.projects, TAGS.clients, TAGS.categories);
  return getProject(String(created._id));
}

/** Update with any subset of fields; the merged project is validated as a whole. */
export async function updateProject(id: string, patch: unknown): Promise<ProjectDTO> {
  const current = await getProject(id);
  const changes = typeof patch === "object" && patch !== null ? patch : {};
  const merged: Record<string, unknown> = { ...toInput(current), ...changes };
  // Unpublishing takes a project out of the selected work too.
  if (merged.isPublished === false) merged.isFeatured = false;
  const input = projectSchema.parse(merged);

  await assertReferences(input, id);
  const becomesFeatured = input.isFeatured && !current.isFeatured;
  if (becomesFeatured) await assertFeaturedRoom(id);

  const update = {
    ...storedFields(input),
    ...(input.displayOrder !== undefined && { displayOrder: input.displayOrder }),
    featuredOrder: input.isFeatured
      ? becomesFeatured
        ? await nextOrder("featuredOrder", { isFeatured: true })
        : current.featuredOrder
      : 0,
    publishedAt: input.isPublished ? (current.publishedAt ? new Date(current.publishedAt) : new Date()) : null,
  };
  await ProjectModel.updateOne({ _id: id }, { $set: update }, { runValidators: true });
  await moveProjectBetweenClients(id, current.client?.id ?? null, input.client);

  const kept = new Set(publicIdsOf(input.coverImage, ...input.galleryImages));
  await cleanupUnusedAssets(publicIdsOf(current.coverImage, ...current.galleryImages).filter((pid) => !kept.has(pid)));

  invalidate(TAGS.projects, TAGS.clients, TAGS.categories);
  return getProject(id);
}

/** Delete a project. Its client stays; only the link to the project is removed. */
export async function deleteProject(id: string) {
  const current = await getProject(id);
  await ProjectModel.deleteOne({ _id: id });
  if (current.client) await ClientModel.updateOne({ _id: current.client.id }, { $pull: { associatedProjects: id } });
  await cleanupUnusedAssets(publicIdsOf(current.coverImage, ...current.galleryImages));
  invalidate(TAGS.projects, TAGS.clients, TAGS.categories);
}

/** Set the order of the list of work: the given projects first, the rest after in their current order. */
export async function reorderProjects(order: string[]) {
  await applyDisplayOrder(ProjectModel, order, "Some of those projects no longer exist. Reload and try again.");
  invalidate(TAGS.projects, TAGS.clients);
}
