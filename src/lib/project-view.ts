import type { CardProject } from "@/components/home/project-cards";
import type { ImageDTO } from "@/lib/admin-types";
import type { MediaImage } from "@/types";

/**
 * Turning stored project data into what the public components render. Used by
 * the public data layer and the dashboard preview, so both agree.
 */

type StoredImage = Pick<ImageDTO, "url" | "alt" | "caption" | "width" | "height" | "tone" | "transparent"> & {
  publicId?: string | null;
};

/** Fallback shape for an image whose size was never recorded: a 4:5 post. */
const FALLBACK = { width: 1600, height: 2000 };

export function toMediaImage(image: StoredImage): MediaImage {
  return {
    src: image.url,
    alt: image.alt,
    width: image.width ?? FALLBACK.width,
    height: image.height ?? FALLBACK.height,
    ...(image.tone && { tone: image.tone }),
    ...(image.transparent && { transparent: true }),
    ...(image.caption && { caption: image.caption }),
    ...(image.publicId && { publicId: image.publicId }),
  };
}

/** The pieces a project page shows: its gallery, or the cover alone when there is no gallery. */
export function projectPieces(project: { coverImage: StoredImage | null; galleryImages: StoredImage[] }): MediaImage[] {
  if (project.galleryImages.length) return project.galleryImages.map(toMediaImage);
  return project.coverImage ? [toMediaImage(project.coverImage)] : [];
}

/** A project as a homepage presentation board. Shared by the homepage and the dashboard's preview of it. */
export function toCardProject(project: {
  slug: string;
  title: string;
  format?: string | null;
  summary?: string | null;
  pieces: MediaImage[];
  categoryName?: string | null;
}): CardProject {
  return {
    slug: project.slug,
    title: project.title,
    format: project.format ?? "",
    ...(project.summary && { summary: project.summary }),
    gallery: project.pieces,
    categoryLabel: project.categoryName ?? "",
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Only confirmed facts: empty values are left out rather than shown blank. */
export function projectFacts(project: {
  categoryName?: string | null;
  format?: string | null;
  pieces: number;
  client?: string | null;
  year?: number | null;
  tools?: string[] | null;
}) {
  return [
    ...(project.categoryName ? [{ label: "Sector", value: project.categoryName }] : []),
    ...(project.format ? [{ label: "Format", value: project.format }] : []),
    { label: "Pieces", value: pad(project.pieces) },
    ...(project.client ? [{ label: "Client", value: project.client }] : []),
    ...(project.year ? [{ label: "Year", value: String(project.year) }] : []),
    ...(project.tools?.length ? [{ label: "Tools", value: project.tools.join(", ") }] : []),
  ];
}
