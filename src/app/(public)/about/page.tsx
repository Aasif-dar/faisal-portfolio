import type { Metadata } from "next";
import Link from "next/link";

import { ProjectCard } from "@/components/portfolio/project-card";
import { JsonLd } from "@/components/shared/json-ld";
import { LocalTime } from "@/components/shared/local-time";
import { MaskReveal } from "@/components/shared/mask-reveal";
import { ContactCta } from "@/components/home/contact-cta";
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
      <JsonLd data={personJsonLd(site, services.map((s) => s.title))} />

      <section aria-labelledby="about-title" className="page-container pt-[calc(var(--header-h)+clamp(2.5rem,7vw,6rem))]">
        <p className="label text-graphite">(About)</p>
        <MaskReveal
          id="about-title"
          as="h1"
          className="mt-6 text-display-lg font-medium"
          lines={[
            `I’m ${site.fullName},`,
            <em key="l2" className="pl-[0.6em] font-serif font-normal tracking-[-0.02em]">
              {withArticle(site.role)}
            </em>,
            ...(place ? [`from ${place}.`] : []),
          ]}
        />
      </section>

      <section aria-label="Profile" className="page-container grid-12 mt-[clamp(3.5rem,8vw,7rem)] gap-y-14">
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
            <dl className="mt-[clamp(2.5rem,5vw,4rem)] grid grid-cols-2 border-t border-rule">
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
                    <Link
                      href={`/services#${service.slug}`}
                      className="group flex min-h-14 items-baseline gap-5 py-3 text-title font-medium"
                    >
                      <span className="label w-6 shrink-0 tabular text-graphite">{pad(i + 1)}</span>
                      <span className="transition-colors duration-300 group-hover:text-signal-deep">{service.title}</span>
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
          <div className="flex flex-wrap items-end justify-between gap-4 border-t border-rule pt-5">
            <h2 id="about-work-title" className="text-display-sm font-medium">
              From the <em className="font-serif font-normal tracking-[-0.01em]">work</em>
            </h2>
            <ArrowLink href="/work">All projects</ArrowLink>
          </div>
          <ul className="mt-[clamp(2rem,4vw,3.5rem)] grid grid-cols-1 gap-x-(--gutter) gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((project) => {
              const count = project.gallery[0].width / project.gallery[0].height < 0.45 ? 3 : 1;
              return (
                <li key={project.slug}>
                  <ProjectCard
                    project={project}
                    categoryLabel={project.categoryName}
                    index={project.order - 1}
                    layouts={{
                      base: { ratio: 4 / 5, count, pad: 0.09, vw: 90 },
                      md: { ratio: 4 / 5, count, pad: 0.09, vw: 30 },
                    }}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <ContactCta />
    </PageTransition>
  );
}
