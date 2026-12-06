import "server-only";

import { isValidObjectId, type Types } from "mongoose";
import type { z } from "zod";

import type { ClientDTO } from "@/lib/admin-types";
import type { Paginated } from "@/lib/api-types";
import { TAGS } from "@/lib/cache-tags";
import { type clientListQuerySchema, clientSchema } from "@/lib/validation/client";

import { ApiError } from "../api";
import { connectToDatabase } from "../db";
import { ClientModel, type IClient, ProjectModel } from "../models";
import { invalidate } from "../revalidate";
import { assertAllowedImage, cleanupUnusedAssets } from "./media";
import { applyDisplayOrder } from "./ordering";
import { escapeRegex, iso } from "./serialize";

type LinkedProject = { _id: Types.ObjectId; title: string; slug: string; isPublished: boolean; client: Types.ObjectId | null };

function toClientDTO(doc: IClient, projects: LinkedProject[]): ClientDTO {
  return {
    id: String(doc._id),
    name: doc.name,
    slug: doc.slug,
    logo: doc.logo?.url
      ? {
          url: doc.logo.url,
          publicId: doc.logo.publicId ?? null,
          alt: doc.logo.alt ?? "",
          ...(doc.logo.width && { width: doc.logo.width }),
          ...(doc.logo.height && { height: doc.logo.height }),
        }
      : null,
    website: doc.website ?? "",
    description: doc.description ?? "",
    associatedProjects: projects.map((p) => ({ id: String(p._id), title: p.title, slug: p.slug, isPublished: p.isPublished })),
    isPublished: doc.isPublished,
    displayOrder: doc.displayOrder ?? 0,
    createdAt: iso(doc.createdAt)!,
    updatedAt: iso(doc.updatedAt)!,
  };
}

/** Linked projects, read from Project.client (the source of truth), in display order. */
async function projectsFor(clientIds: Types.ObjectId[]) {
  const projects = await ProjectModel.find({ client: { $in: clientIds } })
    .sort({ displayOrder: 1 })
    .select("title slug isPublished client")
    .lean<LinkedProject[]>();
  const byClient = new Map<string, LinkedProject[]>();
  for (const project of projects) {
    const key = String(project.client);
    byClient.set(key, [...(byClient.get(key) ?? []), project]);
  }
  return byClient;
}

export async function listClients(query: z.output<typeof clientListQuerySchema>): Promise<Paginated<ClientDTO>> {
  await connectToDatabase();
  const filter: Record<string, unknown> = {};
  if (query.status !== "all") filter.isPublished = query.status === "published";
  if (query.q) filter.name = new RegExp(escapeRegex(query.q), "i");

  const [docs, total] = await Promise.all([
    ClientModel.find(filter)
      .sort({ displayOrder: 1, name: 1 })
      .skip((query.page - 1) * query.pageSize)
      .limit(query.pageSize)
      .lean(),
    ClientModel.countDocuments(filter),
  ]);
  const linked = await projectsFor(docs.map((d) => d._id));
  return {
    items: docs.map((doc) => toClientDTO(doc, linked.get(String(doc._id)) ?? [])),
    page: query.page,
    pageSize: query.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  };
}

export async function getClient(id: string): Promise<ClientDTO> {
  if (!isValidObjectId(id)) throw new ApiError(404, "That client no longer exists.");
  await connectToDatabase();
  const doc = await ClientModel.findById(id).lean();
  if (!doc) throw new ApiError(404, "That client no longer exists.");
  const linked = await projectsFor([doc._id]);
  return toClientDTO(doc, linked.get(String(doc._id)) ?? []);
}

async function assertValid(input: z.output<typeof clientSchema>, excludeId?: string) {
  const errors: Record<string, string> = {};
  const [slugTaken, found] = await Promise.all([
    ClientModel.exists({ slug: input.slug, ...(excludeId && { _id: { $ne: excludeId } }) }),
    ProjectModel.countDocuments({ _id: { $in: input.associatedProjects } }),
  ]);
  if (slugTaken) errors.slug = "Another client already uses this slug.";
  if (found !== new Set(input.associatedProjects).size) errors.associatedProjects = "Some of those projects no longer exist.";
  if (Object.keys(errors).length) throw new ApiError(422, "Please correct the highlighted fields.", errors);
  assertAllowedImage(input.logo, "logo");
}

/**
 * Make `projectIds` exactly the projects linked to this client. Projects moved
 * here leave their previous client; projects dropped are unlinked, never
 * deleted.
 */
async function setAssociations(clientId: string, projectIds: string[]) {
  const unique = [...new Set(projectIds)];
  const current = await ProjectModel.find({ client: clientId }).select("_id").lean();
  const dropped = current.map((p) => String(p._id)).filter((id) => !unique.includes(id));

  if (dropped.length) await ProjectModel.updateMany({ _id: { $in: dropped } }, { $set: { client: null } });
  if (unique.length) {
    await ClientModel.updateMany({ _id: { $ne: clientId } }, { $pullAll: { associatedProjects: unique } });
    await ProjectModel.updateMany({ _id: { $in: unique } }, { $set: { client: clientId } });
  }
  await ClientModel.updateOne({ _id: clientId }, { $set: { associatedProjects: unique } });
}

function storedFields(input: z.output<typeof clientSchema>) {
  return {
    name: input.name,
    slug: input.slug,
    logo: input.logo
      ? {
          url: input.logo.url,
          publicId: input.logo.publicId || null,
          alt: input.logo.alt || input.name,
          ...(input.logo.width && { width: input.logo.width }),
          ...(input.logo.height && { height: input.logo.height }),
        }
      : null,
    website: input.website,
    description: input.description,
    isPublished: input.isPublished,
  };
}

export async function createClient(body: unknown): Promise<ClientDTO> {
  const input = clientSchema.parse(body);
  await connectToDatabase();
  await assertValid(input);
  const last = await ClientModel.findOne().sort({ displayOrder: -1 }).select("displayOrder").lean();
  const created = await ClientModel.create({
    ...storedFields(input),
    displayOrder: input.displayOrder ?? (last?.displayOrder ?? 0) + 1,
    associatedProjects: [],
  });
  await setAssociations(String(created._id), input.associatedProjects);
  invalidate(TAGS.clients, TAGS.projects);
  return getClient(String(created._id));
}

export async function updateClient(id: string, patch: unknown): Promise<ClientDTO> {
  const current = await getClient(id);
  const changes = typeof patch === "object" && patch !== null ? patch : {};
  const input = clientSchema.parse({
    name: current.name,
    slug: current.slug,
    logo: current.logo,
    website: current.website,
    description: current.description,
    associatedProjects: current.associatedProjects.map((p) => p.id),
    isPublished: current.isPublished,
    displayOrder: current.displayOrder,
    ...changes,
  });
  await assertValid(input, id);

  await ClientModel.updateOne(
    { _id: id },
    { $set: { ...storedFields(input), ...(input.displayOrder !== undefined && { displayOrder: input.displayOrder }) } },
    { runValidators: true },
  );
  if ("associatedProjects" in changes) await setAssociations(id, input.associatedProjects);

  const oldLogo = current.logo?.publicId;
  if (oldLogo && oldLogo !== input.logo?.publicId) await cleanupUnusedAssets([oldLogo]);

  invalidate(TAGS.clients, TAGS.projects);
  return getClient(id);
}

/** Delete a client. Its projects are kept and simply no longer linked to a client. */
export async function deleteClient(id: string) {
  const current = await getClient(id);
  await ProjectModel.updateMany({ client: id }, { $set: { client: null } });
  await ClientModel.deleteOne({ _id: id });
  if (current.logo?.publicId) await cleanupUnusedAssets([current.logo.publicId]);
  invalidate(TAGS.clients, TAGS.projects);
  return { unlinkedProjects: current.associatedProjects.length };
}

export async function reorderClients(order: string[]) {
  await applyDisplayOrder(ClientModel, order, "Some of those clients no longer exist. Reload and try again.");
  invalidate(TAGS.clients);
}
