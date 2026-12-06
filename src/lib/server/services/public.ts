import "server-only";

import type { ClientDTO, ImageDTO, ProjectDTO, ProjectListItem, SettingsDTO } from "@/lib/admin-types";

/**
 * What the public API may return. Drafts never get here, and internal fields
 * (ids, storage keys, ordering, timestamps beyond publication) are left out.
 */

function publicImage(image: Pick<ImageDTO, "url" | "alt" | "width" | "height"> & { caption?: string } | null) {
  if (!image) return null;
  return {
    url: image.url,
    alt: image.alt,
    ...(image.caption && { caption: image.caption }),
    ...(image.width && { width: image.width }),
    ...(image.height && { height: image.height }),
  };
}

const ref = (r: { name: string; slug: string } | null) => (r ? { name: r.name, slug: r.slug } : null);

export function publicProject(p: ProjectDTO) {
  return {
    slug: p.slug,
    title: p.title,
    category: ref(p.category),
    projectType: p.projectType || null,
    shortDescription: p.shortDescription || null,
    description: p.description || null,
    coverImage: publicImage(p.coverImage ?? p.galleryImages[0] ?? null),
    galleryImages: p.galleryImages.map(publicImage),
    client: ref(p.client),
    projectYear: p.projectYear,
    toolsUsed: p.toolsUsed,
    isFeatured: p.isFeatured,
    seoTitle: p.seoTitle || null,
    seoDescription: p.seoDescription || null,
    publishedAt: p.publishedAt,
  };
}

export function publicProjectSummary(p: ProjectListItem) {
  return {
    slug: p.slug,
    title: p.title,
    category: ref(p.category),
    projectType: p.projectType || null,
    coverImage: publicImage(p.coverImage),
    client: ref(p.client),
    projectYear: p.projectYear,
    isFeatured: p.isFeatured,
  };
}

export function publicClient(c: ClientDTO) {
  return {
    name: c.name,
    slug: c.slug,
    logo: c.logo ? { url: c.logo.url, alt: c.logo.alt || c.name, width: c.logo.width, height: c.logo.height } : null,
    website: c.website || null,
    description: c.description || null,
    projects: c.associatedProjects.filter((p) => p.isPublished).map((p) => ({ title: p.title, slug: p.slug })),
  };
}

export function publicSettings(s: SettingsDTO) {
  return {
    siteName: s.siteName,
    designerName: s.designerName,
    profession: s.profession,
    tagline: s.tagline || null,
    description: s.description || null,
    location: s.location,
    timezone: s.timezone,
    email: s.email || null,
    phone: s.phone || null,
    whatsapp: s.whatsapp || null,
    socialLinks: s.socialLinks,
    profileImage: publicImage(s.profileImage),
    availabilityStatus: s.availabilityStatus === "hidden" ? null : s.availabilityStatus,
    introduction: s.introduction || null,
    bio: s.bio,
    services: s.services,
  };
}
