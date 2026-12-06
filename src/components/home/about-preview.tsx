import { ProjectMedia } from "@/components/shared/project-media";
import { ArrowLink } from "@/components/shared/pill-link";
import { Reveal } from "@/components/shared/reveal";
import { ScrollWords } from "@/components/shared/scroll-words";
import type { About } from "@/content/about";

export function AboutPreview({ about }: { about: About }) {
  return (
    <section aria-labelledby="about-title" className="section-y">
      <div className="page-container grid-12 gap-y-12">
        <figure className="col-span-3 md:col-span-4 md:col-start-2 md:self-start lg:col-span-3 lg:col-start-2">
          <ProjectMedia
            image={about.portrait}
            parallax={4}
            sizes="(min-width: 1024px) 24vw, (min-width: 768px) 32vw, 75vw"
          />
          <figcaption className="label mt-3 flex justify-between gap-4 text-graphite">
            <span className="text-ink">{about.name}</span>
            <span>{about.role}</span>
          </figcaption>
        </figure>

        <div className="col-span-4 md:col-span-6 md:col-start-7 lg:col-span-6 lg:col-start-7">
          <p className="label text-graphite">(03) — About</p>
          <ScrollWords
            as="h2"
            id="about-title"
            text={about.intro}
            className="mt-6 font-serif text-[clamp(2.25rem,4.6vw,5rem)] leading-none tracking-[-0.015em]"
          />

          <Reveal className="mt-[clamp(2rem,4vw,3.5rem)] max-w-[44ch] space-y-4 text-lead text-graphite">
            {about.bio.map((paragraph) => (
              <p key={paragraph.slice(0, 24)}>{paragraph}</p>
            ))}
          </Reveal>

          <Reveal
            delay={0.1}
            className="mt-[clamp(2.5rem,5vw,4rem)] flex flex-wrap items-center justify-between gap-6 border-t border-rule pt-4"
          >
            <p className="label text-graphite">{about.location}</p>
            <ArrowLink href="/about">More about Faisal</ArrowLink>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
