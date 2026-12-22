import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { ProjectCard } from "@/components/portfolio/project-card";
import { JsonLd } from "@/components/shared/json-ld";
import { LocalTime } from "@/components/shared/local-time";
import { CountUp } from "@/components/shared/count-up";
import { ContactCta } from "@/components/home/contact-cta";
import { PageHero } from "@/components/shared/page-hero";
import { PageTransition } from "@/components/shared/page-transition";
import { ProjectMedia } from "@/components/shared/project-media";
import { ArrowLink } from "@/components/shared/pill-link";
import { Reveal } from "@/components/shared/reveal";
import { getCategories, getProjects, getSelectedWork } from "@/lib/data/projects";
import { getServices, getSiteProfile } from "@/lib/data/site";
import { personJsonLd } from "@/lib/seo";
import { withArticle } from "@/lib/site-profile";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteProfile();
  const from = site.location.short ? ` from ${site.location.short}` : "";
  return {
    title: "About",
    description: `${site.name} is ${withArticle(site.role)}${from}, designing social media, posters and print.`,
    alternates: { canonical: "/about" },
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Break a sentence into display lines of about `max` characters, never splitting a word. */
function toLines(text: string, max = 18) {
  const lines: string[] = [];
  for (const word of text.split(" ")) {
    const last = lines.at(-1);
    if (last !== undefined && `${last} ${word}`.length <= max) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

export default async function AboutPage() {
  const [site, services, categories, projects, selected] = await Promise.all([
    getSiteProfile(),
    getServices(),
    getCategories(),
    getProjects(),
    getSelectedWork(),
  ]);
  const featured = selected.slice(0, 3);
  const place = site.location.region || site.location.city || site.location.country;

  const counts = new Map<string, number>();
  for (const p of projects) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);

  return (
    <PageTransition>
      <JsonLd
        data={personJsonLd(
          site,
          services.map((s) => s.title),
        )}
      />

      <PageHero
        id="about-title"
        label="About"
        meta={site.location.short}
        size="md"
        lines={toLines(`I’m ${site.fullName}, ${withArticle(site.role)}${place ? ` from ${place}` : ""}.`)}
      />

      <section aria-label="Profile" className="page-container grid-12 mt-[clamp(3rem,6vw,5.5rem)] gap-y-14">
        {site.portrait && (
          <figure className="col-span-4 md:sticky md:top-[calc(var(--header-h)+1.5rem)] md:col-span-5 md:self-start lg:col-span-4">
            <ProjectMedia
              image={site.portrait}
              preload
              sizes="(min-width: 1024px) 30vw, (min-width: 768px) 40vw, 90vw"
            />
            <figcaption className="label mt-3 flex justify-between gap-4 text-graphite">
              <span className="text-ink">{site.fullName}</span>
              {site.location.full && <span>{site.location.full}</span>}
            </figcaption>
          </figure>
        )}

        <div className="col-span-4 md:col-span-6 md:col-start-7 lg:col-span-6 lg:col-start-7">
          {site.bio.length > 0 && (
            <Reveal className="space-y-5 text-[clamp(1.25rem,1.9vw,1.75rem)] leading-[1.35] tracking-[-0.015em]">
              {site.bio.map((paragraph, i) => (
                <p key={`${i}-${paragraph.slice(0, 24)}`}>{paragraph}</p>
              ))}
            </Reveal>
          )}

          <Reveal delay={0.05}>
            <dl className="mt-[clamp(2.5rem,5vw,4rem)] grid grid-cols-3 border-t border-ink">
              {[
                { label: "Projects", value: projects.length },
                { label: "Sectors", value: categories.length },
                { label: "Services", value: services.length },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="flex flex-col-reverse border-r border-rule py-5 pr-4 last:border-r-0 [&:not(:first-child)]:pl-4"
                >
                  <dt className="label mt-3 text-graphite">{stat.label}</dt>
                  <dd className="font-wide text-[clamp(2rem,4vw,3.5rem)] leading-none font-extrabold tracking-[-0.03em]">
                    <CountUp value={stat.value} />
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>

          <Reveal delay={0.05}>
            <dl className="grid grid-cols-2 border-y border-rule">
              {site.location.full && (
                <div className="border-r border-b border-rule py-4 pr-4">
                  <dt className="label text-graphite">Based in</dt>
                  <dd className="mt-1.5 font-medium">{site.location.full}</dd>
                </div>
              )}
              <div className="border-b border-rule py-4 pl-4">
                <dt className="label text-graphite">Local time</dt>
                <dd className="mt-1.5 font-medium">
                  <LocalTime /> {site.location.zoneLabel}
                </dd>
              </div>
            </dl>
          </Reveal>

          {services.length > 0 && (
            <Reveal delay={0.1} className="mt-[clamp(3rem,6vw,5rem)]">
              <h2 className="label text-graphite">What I design</h2>
              <ol className="mt-4 border-t border-rule">
                {services.map((service, i) => (
                  <li key={service.slug} className="border-b border-rule">
                    <Link href={`/services#${service.slug}`} className="group flex min-h-16 items-center gap-5 py-4">
                      <span className="label w-6 shrink-0 tabular text-graphite transition-colors duration-300 group-hover:text-signal-deep">
                        {pad(i + 1)}
                      </span>
                      <span className="flex-1 font-wide text-[clamp(1rem,1.6vw,1.375rem)] font-bold tracking-[-0.01em] uppercase transition-transform duration-700 ease-out-expo group-hover:translate-x-2">
                        {service.title}
                      </span>
                      <ArrowUpRight
                        aria-hidden
                        className="size-4 text-graphite transition-[rotate,color] duration-500 ease-out-expo group-hover:rotate-45 group-hover:text-ink"
                      />
                    </Link>
                  </li>
                ))}
              </ol>
            </Reveal>
          )}

          {categories.length > 0 && (
            <Reveal delay={0.1} className="mt-[clamp(3rem,6vw,5rem)]">
              <h2 className="label text-graphite">Sectors in the portfolio</h2>
              <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
                {categories.map((category) => (
                  <li key={category.slug} className="flex items-baseline gap-1.5 text-[1.0625rem]">
                    {category.name}
                    <span className="label tabular text-graphite">({pad(counts.get(category.slug) ?? 0)})</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          )}
        </div>
      </section>

      {featured.length > 0 && (
        <section aria-labelledby="about-work-title" className="page-container section-y">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-4">
            <h2 id="about-work-title" className="wide-label text-[clamp(0.9375rem,1.5vw,1.25rem)] font-bold">
              From the work
            </h2>
            <ArrowLink href="/work">All projects</ArrowLink>
          </div>
          <ul className="mt-[clamp(2rem,4vw,3.5rem)] grid grid-cols-1 gap-x-(--gutter) gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((project) => (
              <li key={project.slug}>
                <ProjectCard project={project} categoryLabel={project.categoryName} index={project.order - 1} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <ContactCta />
    </PageTransition>
  );
}
