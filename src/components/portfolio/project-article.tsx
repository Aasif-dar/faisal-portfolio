import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { RollText } from "@/components/navigation/roll-text";
import { MaskReveal } from "@/components/shared/mask-reveal";
import { Reveal } from "@/components/shared/reveal";
import type { MediaImage } from "@/types";

import { ProjectGallery } from "./project-gallery";

export type ProjectFact = { label: string; value: string };

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * A project page's article: back link and position, the title, its confirmed
 * facts and summary, then every piece. Shared by the public project page and
 * the dashboard preview so both render exactly the same thing.
 */
export function ProjectArticle({
  title,
  facts,
  summary,
  description,
  gallery,
  position,
  back = { href: "/work", label: "All work" },
}: {
  title: string;
  facts: ProjectFact[];
  summary?: string;
  /** Longer write-up; blank lines separate paragraphs. */
  description?: string;
  gallery: MediaImage[];
  position?: { index: number; total: number };
  back?: { href: string; label: string };
}) {
  return (
    <article>
      <header className="page-container pt-[calc(var(--header-h)+clamp(2rem,5vw,4.5rem))]">
        <div className="label flex items-center justify-between gap-4 text-graphite">
          <Link href={back.href} className="group -ml-1 inline-flex min-h-11 items-center gap-2 px-1 text-ink">
            <ArrowLeft aria-hidden className="size-4 transition-transform duration-500 ease-out-expo group-hover:-translate-x-0.5" />
            <RollText>{back.label}</RollText>
          </Link>
          {position && (
            <p className="tabular">
              ({pad(position.index + 1)}/{pad(position.total)})
            </p>
          )}
        </div>

        <MaskReveal as="h1" className="mt-[clamp(1.5rem,4vw,3.5rem)] max-w-[14ch] text-display-lg font-medium" lines={[title]} />

        <Reveal delay={0.15}>
          <dl className="mt-[clamp(2rem,4vw,3.5rem)] grid grid-cols-2 border-t border-rule md:grid-cols-4">
            {facts.map((fact) => (
              <div key={fact.label} className="border-b border-rule py-3.5 md:border-b-0 md:pr-4">
                <dt className="label text-graphite">{fact.label}</dt>
                <dd className="mt-1.5 text-[1.0625rem] font-medium">{fact.value}</dd>
              </div>
            ))}
          </dl>
          {summary && <p className="mt-8 max-w-[48ch] text-lead">{summary}</p>}
          {description && (
            <div className="mt-6 max-w-[62ch] space-y-4 text-[1.0625rem] leading-relaxed whitespace-pre-line text-graphite">
              {description.split(/\n\s*\n/).map((paragraph, i) => (
                <p key={`${i}-${paragraph.slice(0, 24)}`}>{paragraph.trim()}</p>
              ))}
            </div>
          )}
        </Reveal>
      </header>

      <section aria-label={`${title} — all pieces`} className="page-container mt-[clamp(3rem,7vw,6rem)]">
        <ProjectGallery images={gallery} title={title} />
      </section>
    </article>
  );
}
