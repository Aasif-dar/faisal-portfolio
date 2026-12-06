import "server-only";

import type { Types } from "mongoose";
import { cacheLife, cacheTag } from "next/cache";

import { categories as staticCategories, projects as staticProjects } from "@/content/projects";
import { TAGS } from "@/lib/cache-tags";
import { projectPieces, toMediaImage } from "@/lib/project-view";
import { connectToDatabase } from "@/lib/server/db";
import { databaseConfigured } from "@/lib/server/env";
import { CategoryModel, type IProject, ProjectModel } from "@/lib/server/models";
import { imageDTO } from "@/lib/server/services/serialize";
import type { Category, Project } from "@/types";

import { getSelectedWorkLimit } from "./site";

/**
 * Data access for the public work. Pages and components only ever call these
 * functions. Only published projects are read; drafts never reach the site.
 *
 * Everything comes from one cached snapshot of the portfolio (a few dozen
 * projects), expired by the dashboard whenever a project, category or client
 * changes, and refreshed daily in case the database was edited another way.
 */

type Portfolio = {
  /** Published projects in display order. */
  projects: Project[];
  /** Slugs of the selected work, in its order. */
  selected: string[];
  /** Shown categories that have published work, in their order. */
  categories: Category[];
};

type CategoryRef = { _id: Types.ObjectId; name: string; slug: string; isActive: boolean };
type ClientRef = { _id: Types.ObjectId; name: string; isPublished: boolean };
type LeanProject = Omit<IProject, "category" | "client"> & { category: CategoryRef | null; client: ClientRef | null };

function toProject(doc: LeanProject): Omit<Project, "order"> | null {
  const cover = imageDTO(doc.coverImage);
  const gallery = projectPieces({
    coverImage: cover,
    galleryImages: doc.galleryImages.map((image) => imageDTO(image)).filter((image) => image !== null),
  });
  if (gallery.length === 0) return null;
  // A hidden category is left off the public site, along with its name.
  const category = doc.category?.isActive ? doc.category : null;
  const tools = doc.toolsUsed ?? [];
  return {
    slug: doc.slug,
    title: doc.title,
    category: category?.slug ?? "",
    categoryName: category?.name ?? "",
    format: doc.projectType ?? "",
    ...(doc.shortDescription && { summary: doc.shortDescription }),
    ...(doc.description && { description: doc.description }),
    ...(doc.client?.isPublished && { client: doc.client.name }),
    ...(doc.projectYear && { year: doc.projectYear }),
    ...(tools.length > 0 && { tools }),
    ...((doc.seoTitle || doc.seoDescription) && {
      seo: { title: doc.seoTitle ?? "", description: doc.seoDescription ?? "" },
    }),
    cover: cover ? toMediaImage(cover) : gallery[0],
    gallery,
    featured: doc.isFeatured,
  };
}

async function fromDatabase(): Promise<Portfolio> {
  await connectToDatabase();
  const [docs, shownCategories] = await Promise.all([
    ProjectModel.find({ isPublished: true })
      .sort({ displayOrder: 1, createdAt: 1 })
      .populate([
        { path: "category", select: "name slug isActive" },
        { path: "client", select: "name isPublished" },
      ])
      .lean<LeanProject[]>(),
    CategoryModel.find({ isActive: true }).sort({ displayOrder: 1, name: 1 }).select("name slug").lean(),
  ]);

  const projects = docs
    .map(toProject)
    .filter((project) => project !== null)
    .map((project, i) => ({ ...project, order: i + 1 }));
  const shown = new Set(projects.map((p) => p.slug));
  const selected = docs
    .filter((doc) => doc.isFeatured && shown.has(doc.slug))
    .sort((a, b) => (a.featuredOrder ?? 0) - (b.featuredOrder ?? 0))
    .map((doc) => doc.slug);
  const used = new Set(projects.map((p) => p.category));
  const categories = shownCategories.filter((c) => used.has(c.slug)).map((c) => ({ slug: c.slug, name: c.name }));
  return { projects, selected, categories };
}

function fromStaticContent(): Portfolio {
  const projects = [...staticProjects].sort((a, b) => a.order - b.order);
  const used = new Set(projects.map((p) => p.category));
  return {
    projects,
    selected: projects.filter((p) => p.featured).map((p) => p.slug),
    categories: staticCategories.filter((c) => used.has(c.slug)),
  };
}

async function readPortfolio(): Promise<Portfolio> {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.projects, TAGS.categories, TAGS.clients);
  return databaseConfigured() ? fromDatabase() : fromStaticContent();
}

export async function getProjects(): Promise<Project[]> {
  return (await readPortfolio()).projects;
}

/** The homepage's selected work, in its order, up to the limit set in the dashboard. */
export async function getSelectedWork(): Promise<Project[]> {
  const [{ projects, selected }, limit] = await Promise.all([readPortfolio(), getSelectedWorkLimit()]);
  const bySlug = new Map(projects.map((p) => [p.slug, p]));
  return selected
    .slice(0, limit)
    .map((slug) => bySlug.get(slug))
    .filter((project) => project !== undefined);
}

export async function getProjectBySlug(slug: string): Promise<Project | null> {
  return (await getProjects()).find((p) => p.slug === slug) ?? null;
}

export async function getProjectsBySlugs(slugs: string[]): Promise<Map<string, Project>> {
  const wanted = new Set(slugs);
  return new Map((await getProjects()).filter((p) => wanted.has(p.slug)).map((p) => [p.slug, p]));
}

/** Position of a project in the full list, plus the one after it (wrapping). */
export async function getProjectNeighbours(slug: string) {
  const all = await getProjects();
  const index = all.findIndex((p) => p.slug === slug);
  if (index === -1) return null;
  return { index, total: all.length, next: all[(index + 1) % all.length] };
}

/** Shown categories that have at least one published project, in their order. */
export async function getCategories(): Promise<Category[]> {
  return (await readPortfolio()).categories;
}
