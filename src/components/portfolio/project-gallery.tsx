import type { CSSProperties } from "react";

import { ProjectMedia } from "@/components/shared/project-media";
import type { MediaImage } from "@/types";

/**
 * Every piece of a project, whole and large. Pieces share one row height
 * (most of the viewport, or what a 4:5 post needs to fit the width on
 * phones) and wrap into centred rows, so posts pair up, bookmarks line up,
 * standees sit three across and banners take the full width. A piece is
 * only ever scaled down, never cropped.
 */
export function ProjectGallery({ images, title }: { images: MediaImage[]; title: string }) {
  return (
    <ul
      className="flex flex-wrap items-start justify-center gap-x-(--gutter) gap-y-[clamp(1.5rem,3vw,3rem)]"
      style={
        {
          "--row-h": "min(78svh, calc((100vw - 2 * var(--page-x)) * 1.25), 58rem)",
        } as CSSProperties
      }
    >
      {images.map((image, i) => {
        const ratio = image.width / image.height;
        return (
          <li
            key={image.src}
            className="min-w-0"
            style={{ width: `min(100%, calc(var(--row-h) * ${ratio.toFixed(4)}))` }}
          >
            <figure>
              <ProjectMedia
                image={image}
                preload={i === 0}
                sizes={`(min-width: 768px) ${Math.min(92, Math.ceil(50 * ratio))}vw, ${Math.min(92, Math.ceil(112 * ratio))}vw`}
                frameClassName={
                  image.transparent
                    ? "drop-shadow-[0_18px_22px_rgb(17_17_16/0.16)]"
                    : "shadow-[0_1px_2px_rgb(17_17_16/0.06),0_28px_56px_-28px_rgb(17_17_16/0.45)]"
                }
              />
              <figcaption className="sr-only">
                {title}, piece {i + 1} of {images.length}
              </figcaption>
            </figure>
          </li>
        );
      })}
    </ul>
  );
}
