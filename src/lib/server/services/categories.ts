import "server-only";

import { isValidObjectId, type Types } from "mongoose";

import type { CategoryDTO } from "@/lib/admin-types";
import { TAGS } from "@/lib/cache-tags";
import { categorySchema } from "@/lib/validation/category";

import { ApiError } from "../api";
import { connectToDatabase } from "../db";
import { CategoryModel, type ICategory, ProjectModel } from "../models";
import { invalidate } from "../revalidate";
import { applyDisplayOrder } from "./ordering";

function toCategoryDTO(doc: ICategory, projectCount: number): CategoryDTO {
  return {
    id: String(doc._id),
    name: doc.name,
    slug: doc.slug,
    description: doc.description ?? "",
    displayOrder: doc.displayOrder ?? 0,
    isActive: doc.isActive,
    projectCount,
  };
}

async function counts(ids: Types.ObjectId[]) {
  const rows = await ProjectModel.aggregate<{ _id: Types.ObjectId; count: number }>([
    { $match: { category: { $in: ids } } },
    { $group: { _id: "$category", count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r.count]));
}

export async function listCategories(options: { activeOnly?: boolean } = {}): Promise<CategoryDTO[]> {
  await connectToDatabase();
  const docs = await CategoryModel.find(options.activeOnly ? { isActive: true } : {})
    .sort({ displayOrder: 1, name: 1 })
    .lean();
  const projectCounts = await counts(docs.map((d) => d._id));
  return docs.map((doc) => toCategoryDTO(doc, projectCounts.get(String(doc._id)) ?? 0));
}

export async function getCategory(id: string): Promise<CategoryDTO> {
  if (!isValidObjectId(id)) throw new ApiError(404, "That category no longer exists.");
  await connectToDatabase();
  const doc = await CategoryModel.findById(id).lean();
  if (!doc) throw new ApiError(404, "That category no longer exists.");
  return toCategoryDTO(doc, (await counts([doc._id])).get(String(doc._id)) ?? 0);
}

async function assertSlugFree(slug: string, excludeId?: string) {
  if (await CategoryModel.exists({ slug, ...(excludeId && { _id: { $ne: excludeId } }) })) {
    throw new ApiError(422, "Please correct the highlighted fields.", { slug: "Another category already uses this slug." });
  }
}

export async function createCategory(body: unknown): Promise<CategoryDTO> {
  const input = categorySchema.parse(body);
  await connectToDatabase();
  await assertSlugFree(input.slug);
  const last = await CategoryModel.findOne().sort({ displayOrder: -1 }).select("displayOrder").lean();
  const created = await CategoryModel.create({ ...input, displayOrder: input.displayOrder ?? (last?.displayOrder ?? 0) + 1 });
  invalidate(TAGS.categories, TAGS.projects);
  return getCategory(String(created._id));
}

export async function updateCategory(id: string, patch: unknown): Promise<CategoryDTO> {
  const current = await getCategory(id);
  const changes = typeof patch === "object" && patch !== null ? patch : {};
  const input = categorySchema.parse({ ...current, ...changes });
  await assertSlugFree(input.slug, id);
  await CategoryModel.updateOne({ _id: id }, { $set: input }, { runValidators: true });
  invalidate(TAGS.categories, TAGS.projects);
  return getCategory(id);
}

/** Refused while projects use the category: they would be left without one. */
export async function deleteCategory(id: string) {
  const current = await getCategory(id);
  if (current.projectCount > 0) {
    throw new ApiError(
      409,
      `${current.projectCount} project${current.projectCount === 1 ? " uses" : "s use"} this category. Move ${current.projectCount === 1 ? "it" : "them"} to another category first.`,
    );
  }
  await CategoryModel.deleteOne({ _id: id });
  invalidate(TAGS.categories, TAGS.projects);
}

export async function reorderCategories(order: string[]) {
  await applyDisplayOrder(CategoryModel, order, "Some of those categories no longer exist. Reload and try again.");
  invalidate(TAGS.categories, TAGS.projects);
}
