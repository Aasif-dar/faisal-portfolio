/**
 * Domain types shared by the public site, the data layer and (later) the
 * Mongoose models. Image fields already carry `publicId` so Cloudinary
 * uploads slot in without changing component props.
 */

export type MediaImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** Average colour of the artwork, used to tint its mount. */
  tone?: string;
  /** Shaped artwork with a transparent background (no rectangular shadow). */
  transparent?: boolean;
  caption?: string;
  /** Cloudinary public ID. Present once media is uploaded through the admin. */
  publicId?: string;
};

/** Categories are edited in the dashboard, so any slug is possible. */
export type CategorySlug = string;

export type Category = {
  slug: CategorySlug;
  name: string;
};

export type Project = {
  slug: string;
  /** The brand or title exactly as it appears on the work. */
  title: string;
  /** Slug of the project's category; empty when that category is hidden. */
  category: CategorySlug;
  /** Display name of the category; empty when it is hidden. */
  categoryName: string;
  /** What the pieces are, e.g. "Social media posts". Empty when not given. */
  format: string;
  /** Only when a real description has been provided. Never invented. */
  summary?: string;
  /** Longer write-up for the project page. Only when provided. */
  description?: string;
  /** Only when confirmed. */
  client?: string;
  /** Only when confirmed. */
  year?: number;
  /** Tools used, only when listed. */
  tools?: string[];
  /** Search-engine title and description, when set in the dashboard. */
  seo?: { title: string; description: string };
  /** The image that stands for the project on cards. */
  cover: MediaImage;
  /** Every piece in the project, in order. */
  gallery: MediaImage[];
  featured: boolean;
  /** Position in the list of work, from 1. */
  order: number;
};

/** A brand whose logo appears in the portfolio, linked to the work made for it. */
export type Client = {
  slug: string;
  /** The brand name as it appears on its logo. */
  name: string;
  /** Logo cut from the artwork, transparent background, original colours. */
  logo: { src: string; width: number; height: number };
  /** Slug of the published project with this brand's work, if there is one. */
  project: string | null;
};

export type Service = {
  slug: string;
  title: string;
  /** One line. */
  description: string;
  /** Slug of a project that illustrates this service. May be empty. */
  exampleProject: string;
};
