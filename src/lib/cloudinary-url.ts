/**
 * Optimised Cloudinary delivery URLs. Safe on client and server: it only
 * rewrites public URLs. Non-Cloudinary URLs (shipped web copies) pass through.
 *
 *   https://res.cloudinary.com/<cloud>/image/upload/v1/<id>.jpg
 *   → https://res.cloudinary.com/<cloud>/image/upload/f_auto,q_auto,c_limit,w_800/v1/<id>.jpg
 */
const UPLOAD_SEGMENT = "/image/upload/";

export function isCloudinaryUrl(url: string) {
  return url.includes(UPLOAD_SEGMENT) && /^https?:\/\//.test(url);
}

type Options = {
  width?: number;
  height?: number;
  crop?: "limit" | "fill" | "fit" | "pad";
  quality?: "auto" | "auto:good" | "auto:best";
  /** Let Cloudinary pick AVIF/WebP per browser. Off for URLs handed to next/image, which converts itself. */
  autoFormat?: boolean;
};

export function cloudinaryUrl(url: string, options: Options = {}) {
  if (!isCloudinaryUrl(url)) return url;
  const { width, height, crop = "limit", quality = "auto", autoFormat = true } = options;
  const parts = [
    autoFormat && "f_auto",
    `q_${quality}`,
    (width || height) && `c_${crop}`,
    width && `w_${Math.round(width)}`,
    height && `h_${Math.round(height)}`,
  ].filter(Boolean);
  const index = url.indexOf(UPLOAD_SEGMENT) + UPLOAD_SEGMENT.length;
  return `${url.slice(0, index)}${parts.join(",")}/${url.slice(index)}`;
}

/** Thumbnail for dashboard lists and pickers. */
export function thumbnailUrl(url: string, size = 480) {
  return cloudinaryUrl(url, { width: size, height: size, crop: "limit", quality: "auto:good" });
}

/**
 * Source for next/image on the public site: capped at a sensible size so the
 * optimiser never fetches a full-resolution original, then resized per
 * device by Next.js.
 */
export function publicImageUrl(url: string) {
  return cloudinaryUrl(url, { width: 2400, crop: "limit", quality: "auto:best", autoFormat: false });
}

/**
 * next/image loader for Cloudinary images: each srcset width is resized and
 * converted (AVIF/WebP) by Cloudinary itself, so the Next.js optimiser is not
 * involved. Shipped web copies keep the default loader.
 */
const cloudinaryLoader = ({ src, width }: { src: string; width: number; quality?: number }) =>
  cloudinaryUrl(src, { width, crop: "limit", quality: "auto:good" });

export function imageLoader(src: string) {
  return isCloudinaryUrl(src) ? cloudinaryLoader : undefined;
}
