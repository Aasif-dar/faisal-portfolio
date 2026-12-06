import "server-only";

import type { SelectedWorkDTO } from "@/lib/admin-types";
import { TAGS } from "@/lib/cache-tags";
import { projectPieces } from "@/lib/project-view";
import { selectedWorkSchema } from "@/lib/validation/selected-work";

import { ApiError } from "../api";
import { connectToDatabase } from "../db";
import { defaultSettings } from "../defaults";
import { ProjectModel, SiteSettingsModel } from "../models";
import { invalidate } from "../revalidate";
import { toListItem } from "./projects";
import { imageDTO } from "./serialize";
import { getSettings } from "./settings";

const POPULATE = [
  { path: "category", select: "name slug" },
  { path: "client", select: "name slug" },
];

/** The homepage's selected work: chosen projects in order, and the published ones that could join. */
export async function getSelectedWork(): Promise<SelectedWorkDTO> {
  await connectToDatabase();
  const [settings, published] = await Promise.all([
    getSettings(),
    ProjectModel.find({ isPublished: true }).sort({ displayOrder: 1 }).populate(POPULATE).lean(),
  ]);
  const items = published.map((doc) => {
    const project = doc as unknown as Parameters<typeof toListItem>[0];
    const pieces = projectPieces({
      coverImage: imageDTO(project.coverImage),
      galleryImages: project.galleryImages.map((image) => imageDTO(image)).filter((image) => image !== null),
    });
    return { ...toListItem(project), summary: project.shortDescription ?? "", pieces };
  });
  return {
    limit: settings.selectedWorkLimit,
    selected: items.filter((p) => p.isFeatured).sort((a, b) => a.featuredOrder - b.featuredOrder),
    available: items.filter((p) => !p.isFeatured),
  };
}

/**
 * Replace the selection: exactly these projects, in this order, are featured.
 * Only published projects can be chosen.
 */
export async function saveSelectedWork(body: unknown): Promise<SelectedWorkDTO> {
  const { projectIds, limit } = selectedWorkSchema.parse(body);
  await connectToDatabase();

  const eligible = await ProjectModel.countDocuments({ _id: { $in: projectIds }, isPublished: true });
  if (eligible !== projectIds.length) {
    throw new ApiError(422, "Only published projects can be selected. Reload the page and try again.");
  }

  await ProjectModel.updateMany({ isFeatured: true, _id: { $nin: projectIds } }, { $set: { isFeatured: false, featuredOrder: 0 } });
  if (projectIds.length) {
    await ProjectModel.bulkWrite(
      projectIds.map((id, i) => ({
        updateOne: { filter: { _id: id }, update: { $set: { isFeatured: true, featuredOrder: i + 1 } } },
      })),
    );
  }

  const existing = await SiteSettingsModel.exists({ key: "site" });
  if (existing) {
    await SiteSettingsModel.updateOne({ key: "site" }, { $set: { selectedWorkLimit: limit } });
  } else {
    await SiteSettingsModel.create({ ...defaultSettings(), key: "site", selectedWorkLimit: limit });
  }

  invalidate(TAGS.projects, TAGS.settings);
  return getSelectedWork();
}
