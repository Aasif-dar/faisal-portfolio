import "server-only";

import type { OverviewDTO } from "@/lib/admin-types";

import { connectToDatabase } from "../db";
import { ClientModel, MediaModel, ProjectModel, SiteSettingsModel } from "../models";
import { toListItem } from "./projects";
import { getSelectedWorkLimit } from "./settings";
import { iso } from "./serialize";

const POPULATE = [
  { path: "category", select: "name slug" },
  { path: "client", select: "name slug" },
];

/** Dashboard figures, all counted from the database. */
export async function getOverview(): Promise<OverviewDTO> {
  await connectToDatabase();
  const [projects, published, clients, selected, media, limit, recent, recentClients, settings] = await Promise.all([
    ProjectModel.countDocuments(),
    ProjectModel.countDocuments({ isPublished: true }),
    ClientModel.countDocuments(),
    ProjectModel.countDocuments({ isPublished: true, isFeatured: true }),
    MediaModel.countDocuments(),
    getSelectedWorkLimit(),
    ProjectModel.find().sort({ updatedAt: -1 }).limit(6).populate(POPULATE).lean(),
    ClientModel.find().sort({ updatedAt: -1 }).limit(4).select("name isPublished updatedAt createdAt").lean(),
    SiteSettingsModel.findOne({ key: "site" }).select("updatedAt").lean(),
  ]);

  const recentProjects = recent.map((doc) => toListItem(doc as unknown as Parameters<typeof toListItem>[0]));

  const updates: OverviewDTO["recentUpdates"] = [
    ...recentProjects.map((p) => ({
      kind: "project" as const,
      id: p.id,
      label: p.title,
      detail: p.isPublished ? "Project · published" : "Project · draft",
      updatedAt: p.updatedAt,
    })),
    ...recentClients.map((c) => ({
      kind: "client" as const,
      id: String(c._id),
      label: c.name,
      detail: c.isPublished ? "Client · shown" : "Client · hidden",
      updatedAt: iso(c.updatedAt)!,
    })),
    ...(settings ? [{ kind: "settings" as const, id: null, label: "Site settings", detail: "Settings", updatedAt: iso(settings.updatedAt)! }] : []),
  ]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 8);

  return {
    counts: {
      projects,
      published,
      drafts: projects - published,
      clients,
      selected,
      selectedLimit: limit,
      media,
    },
    recentProjects: recentProjects.slice(0, 5),
    recentUpdates: updates,
  };
}
