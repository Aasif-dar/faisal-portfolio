/**
 * Data shapes the API returns to the dashboard. Shared by the services that
 * produce them and the client code that renders them. Nothing here carries
 * secrets: no password hashes, tokens or credentials.
 */
import type { SettingsInput } from "@/lib/validation/settings";
import type { MediaImage } from "@/types";

export type ImageDTO = {
  url: string;
  publicId: string | null;
  alt: string;
  caption: string;
  width?: number;
  height?: number;
  tone?: string;
  transparent?: boolean;
  displayOrder: number;
};

export type RefDTO = { id: string; name: string; slug: string };

export type ProjectDTO = {
  id: string;
  title: string;
  slug: string;
  category: RefDTO | null;
  shortDescription: string;
  description: string;
  coverImage: ImageDTO | null;
  galleryImages: ImageDTO[];
  client: RefDTO | null;
  projectYear: number | null;
  projectType: string;
  toolsUsed: string[];
  isPublished: boolean;
  publishedAt: string | null;
  isFeatured: boolean;
  featuredOrder: number;
  displayOrder: number;
  seoTitle: string;
  seoDescription: string;
  createdAt: string;
  updatedAt: string;
};

export type ProjectListItem = Pick<
  ProjectDTO,
  | "id"
  | "title"
  | "slug"
  | "category"
  | "client"
  | "coverImage"
  | "isPublished"
  | "isFeatured"
  | "featuredOrder"
  | "displayOrder"
  | "projectYear"
  | "projectType"
  | "updatedAt"
> & { imageCount: number };

export type ClientDTO = {
  id: string;
  name: string;
  slug: string;
  logo: { url: string; publicId: string | null; alt: string; width?: number; height?: number } | null;
  website: string;
  description: string;
  associatedProjects: { id: string; title: string; slug: string; isPublished: boolean }[];
  isPublished: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type CategoryDTO = {
  id: string;
  name: string;
  slug: string;
  description: string;
  displayOrder: number;
  isActive: boolean;
  projectCount: number;
};

export type MediaUsage = { kind: "project" | "client" | "settings"; id: string | null; label: string; published: boolean };

export type MediaDTO = {
  id: string;
  publicId: string;
  url: string;
  folder: "projects" | "clients" | "profile";
  format: string;
  width: number;
  height: number;
  bytes: number;
  originalFilename: string;
  alt: string;
  tone?: string;
  createdAt: string;
  usage: MediaUsage[];
};

export type SettingsDTO = SettingsInput & { updatedAt: string | null };

/** A published project as selected work, with what its homepage board shows. */
export type SelectedWorkItem = ProjectListItem & { summary: string; pieces: MediaImage[] };

export type SelectedWorkDTO = {
  limit: number;
  selected: SelectedWorkItem[];
  available: SelectedWorkItem[];
};

export type OverviewDTO = {
  counts: {
    projects: number;
    published: number;
    drafts: number;
    clients: number;
    selected: number;
    selectedLimit: number;
    media: number;
  };
  recentProjects: ProjectListItem[];
  recentUpdates: { kind: "project" | "client" | "settings"; id: string | null; label: string; detail: string; updatedAt: string }[];
};

export type UploadSignatureDTO = {
  uploadUrl: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  allowedFormats: string;
  maxBytes: number;
};

/** A message from the public contact form, as the dashboard sees it (never the IP hash). */
export type MessageDTO = {
  id: string;
  name: string;
  email: string;
  message: string;
  read: boolean;
  createdAt: string;
};
