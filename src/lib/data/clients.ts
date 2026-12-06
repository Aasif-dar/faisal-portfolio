import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { clients as staticClients } from "@/content/clients";
import { TAGS } from "@/lib/cache-tags";
import { connectToDatabase } from "@/lib/server/db";
import { databaseConfigured } from "@/lib/server/env";
import { ClientModel, ProjectModel } from "@/lib/server/models";
import type { Client } from "@/types";

/** Shape assumed for a logo whose size was never recorded. */
const FALLBACK_LOGO = { width: 300, height: 200 };

/**
 * Brands shown in the homepage logo strip, in display order: published
 * clients that have a logo, each linked to its first published project.
 */
export async function getClients(): Promise<Client[]> {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.clients, TAGS.projects);
  if (!databaseConfigured()) return staticClients;

  await connectToDatabase();
  const [docs, projects] = await Promise.all([
    ClientModel.find({ isPublished: true, "logo.url": { $exists: true, $ne: "" } })
      .sort({ displayOrder: 1, name: 1 })
      .select("name slug logo")
      .lean(),
    ProjectModel.find({ isPublished: true, client: { $ne: null } })
      .sort({ displayOrder: 1, createdAt: 1 })
      .select("slug client")
      .lean(),
  ]);

  const firstProject = new Map<string, string>();
  for (const project of projects) {
    const key = String(project.client);
    if (!firstProject.has(key)) firstProject.set(key, project.slug);
  }

  return docs.flatMap((doc) =>
    doc.logo?.url
      ? [
          {
            slug: doc.slug,
            name: doc.name,
            logo: {
              src: doc.logo.url,
              width: doc.logo.width ?? FALLBACK_LOGO.width,
              height: doc.logo.height ?? FALLBACK_LOGO.height,
            },
            project: firstProject.get(String(doc._id)) ?? null,
          },
        ]
      : [],
  );
}
