/**
 * Import the portfolio's existing static content into MongoDB.
 *
 *   npm run migrate:content            # import what is missing
 *   npm run migrate:content -- --dry-run
 *
 * Source: src/content/projects.ts, clients.ts, about.ts, services.ts and
 * src/constants/site.ts. Nothing is invented: titles, formats, alt text,
 * image paths, ordering and the featured selection are copied as they are.
 *
 * Safe to run more than once. Records are matched by slug and only created
 * when missing, so edits made in the dashboard are never overwritten and no
 * duplicates appear. Image paths keep pointing at the web copies in
 * /public/images (see scripts/migrate-media.ts to move them to Cloudinary).
 * The static files are left in place.
 */
import { loadEnvConfig } from "@next/env";
import type { Types } from "mongoose";

import { clients as staticClients } from "../src/content/clients";
import { categories as staticCategories, projects as staticProjects } from "../src/content/projects";
import { connectToDatabase, disconnectFromDatabase } from "../src/lib/server/db";
import { defaultSettings } from "../src/lib/server/defaults";
import {
  AdminModel,
  CategoryModel,
  ClientModel,
  type ImageAsset,
  LoginAttemptModel,
  MediaModel,
  ProjectModel,
  SiteSettingsModel,
} from "../src/lib/server/models";
import type { MediaImage } from "../src/types";

const dryRun = process.argv.includes("--dry-run");

const toAsset = (image: MediaImage, displayOrder: number): ImageAsset => ({
  url: image.src,
  publicId: null,
  alt: image.alt,
  ...(image.caption && { caption: image.caption }),
  width: image.width,
  height: image.height,
  ...(image.tone && { tone: image.tone }),
  ...(image.transparent && { transparent: true }),
  displayOrder,
});

type Tally = { created: number; existing: number };
const tally = (): Tally => ({ created: 0, existing: 0 });

async function main() {
  loadEnvConfig(process.cwd());
  await connectToDatabase();
  for (const model of [AdminModel, CategoryModel, ClientModel, ProjectModel, SiteSettingsModel, MediaModel, LoginAttemptModel]) {
    await model.syncIndexes();
  }

  const report = { categories: tally(), projects: tally(), clients: tally(), links: 0, settings: "existing" };

  // Categories
  const categoryIds = new Map<string, Types.ObjectId>();
  for (const [i, category] of staticCategories.entries()) {
    const existing = await CategoryModel.findOne({ slug: category.slug }).select("_id").lean();
    if (existing) {
      report.categories.existing++;
      categoryIds.set(category.slug, existing._id);
      continue;
    }
    report.categories.created++;
    if (dryRun) continue;
    const created = await CategoryModel.create({ name: category.name, slug: category.slug, displayOrder: i + 1, isActive: true });
    categoryIds.set(category.slug, created._id);
  }

  // Projects, in their original order; the featured ones keep their order as selected work.
  const projectIds = new Map<string, Types.ObjectId>();
  let featuredOrder = 0;
  for (const project of [...staticProjects].sort((a, b) => a.order - b.order)) {
    if (project.featured) featuredOrder++;
    const existing = await ProjectModel.findOne({ slug: project.slug }).select("_id").lean();
    if (existing) {
      report.projects.existing++;
      projectIds.set(project.slug, existing._id);
      continue;
    }
    report.projects.created++;
    if (dryRun) continue;
    const category = categoryIds.get(project.category);
    if (!category) throw new Error(`No category "${project.category}" for ${project.slug}`);
    const created = await ProjectModel.create({
      title: project.title,
      slug: project.slug,
      category,
      projectType: project.format,
      shortDescription: project.summary ?? "",
      description: "",
      coverImage: toAsset(project.cover, 0),
      galleryImages: project.gallery.map(toAsset),
      projectYear: project.year ?? null,
      toolsUsed: [],
      isPublished: true,
      publishedAt: new Date(),
      isFeatured: project.featured,
      featuredOrder: project.featured ? featuredOrder : 0,
      displayOrder: project.order,
    });
    projectIds.set(project.slug, created._id);
  }

  // Clients, each linked to the project with its work.
  for (const [i, client] of staticClients.entries()) {
    const projectId = client.project ? projectIds.get(client.project) : undefined;
    const existing = await ClientModel.findOne({ slug: client.slug }).select("_id").lean();
    let clientId = existing?._id;
    if (existing) {
      report.clients.existing++;
    } else {
      report.clients.created++;
      if (dryRun) continue;
      const created = await ClientModel.create({
        name: client.name,
        slug: client.slug,
        logo: { url: client.logo.src, publicId: null, alt: `${client.name} logo`, width: client.logo.width, height: client.logo.height },
        isPublished: true,
        displayOrder: i + 1,
        associatedProjects: projectId ? [projectId] : [],
      });
      clientId = created._id;
    }
    // Link the project only if nothing else has been set for it.
    if (projectId && clientId && !dryRun) {
      const linked = await ProjectModel.updateOne({ _id: projectId, client: null }, { $set: { client: clientId } });
      if (linked.modifiedCount) {
        report.links++;
        await ClientModel.updateOne({ _id: clientId }, { $addToSet: { associatedProjects: projectId } });
      }
    }
  }

  // Site settings from the original constants, about and services content.
  if (!(await SiteSettingsModel.exists({ key: "site" }))) {
    report.settings = "created";
    if (!dryRun) await SiteSettingsModel.create({ ...defaultSettings(), key: "site" });
  }

  const created = dryRun ? "to create" : "created";
  console.log(dryRun ? "Dry run: nothing was written.\n" : "Migration complete.\n");
  console.log(`Categories  ${report.categories.created} ${created}, ${report.categories.existing} already present`);
  console.log(`Projects    ${report.projects.created} ${created}, ${report.projects.existing} already present`);
  console.log(`Clients     ${report.clients.created} ${created}, ${report.clients.existing} already present`);
  console.log(`Links       ${report.links} project–client links set`);
  console.log(`Settings    ${report.settings === "created" && dryRun ? "to create" : report.settings}`);

  if (!dryRun) {
    const [projects, featured, clients] = await Promise.all([
      ProjectModel.countDocuments(),
      ProjectModel.countDocuments({ isFeatured: true }),
      ClientModel.countDocuments(),
    ]);
    console.log(`\nIn the database: ${projects} projects (${featured} selected work), ${clients} clients.`);
  }
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => disconnectFromDatabase());
