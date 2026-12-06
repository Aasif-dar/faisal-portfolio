import Image from "next/image";

import { isCloudinaryUrl, thumbnailUrl } from "@/lib/cloudinary-url";
import { cn } from "@/lib/utils";

/**
 * A small preview of an image. Cloudinary images use a resized delivery URL;
 * shipped web copies go through the Next.js optimiser.
 */
export function Thumb({
  src,
  alt = "",
  size = 48,
  fit = "cover",
  className,
}: {
  src?: string | null;
  alt?: string;
  size?: number;
  fit?: "cover" | "contain";
  className?: string;
}) {
  if (!src) return <span aria-hidden className={cn("block rounded-md bg-ink/6", className)} style={{ width: size, height: size }} />;
  const objectFit = fit === "cover" ? "object-cover" : "object-contain";

  return (
    <span className={cn("relative block shrink-0 overflow-hidden rounded-md bg-paper-deep", className)} style={{ width: size, height: size }}>
      {isCloudinaryUrl(src) ? (
        // eslint-disable-next-line @next/next/no-img-element -- Cloudinary already resizes and converts this image.
        <img src={thumbnailUrl(src, size * 2)} alt={alt} loading="lazy" decoding="async" className={cn("size-full", objectFit)} />
      ) : (
        <Image src={src} alt={alt} fill sizes={`${size}px`} className={objectFit} />
      )}
    </span>
  );
}

/** A larger preview that shows the whole image inside its box, never cropped. */
export function Preview({ src, alt = "", width = 640, className }: { src: string; alt?: string; width?: number; className?: string }) {
  return (
    <span className={cn("relative block overflow-hidden bg-paper-deep", className)}>
      {isCloudinaryUrl(src) ? (
        // eslint-disable-next-line @next/next/no-img-element -- Cloudinary already resizes and converts this image.
        <img src={thumbnailUrl(src, width)} alt={alt} decoding="async" className="absolute inset-0 size-full object-contain" />
      ) : (
        <Image src={src} alt={alt} fill sizes={`${width}px`} className="object-contain" />
      )}
    </span>
  );
}
