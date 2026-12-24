import type { Metadata } from "next";

import { AboutHero } from "@/components/about/about-hero";
import { DesignIndex } from "@/components/about/design-index";
import { ExperienceTimeline } from "@/components/about/experience-timeline";
import { KashmirHero } from "@/components/about/kashmir-hero";
import { ProjectCard } from "@/components/portfolio/project-card";
import { JsonLd } from "@/components/shared/json-ld";
import { ContactCta } from "@/components/home/contact-cta";
import { PageTransition } from "@/components/shared/page-transition";
import { ArrowLink } from "@/components/shared/pill-link";
import { getProjectsBySlugs, getSelectedWork } from "@/lib/data/projects";
import { getExperience, getServices, getSiteProfile } from "@/lib/data/site";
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

export default async function AboutPage() {
  const [site, services, selected, experience] = await Promise.all([
    getSiteProfile(),
    getServices(),
    getSelectedWork(),
    getExperience(),
  ]);
  const examples = await getProjectsBySlugs(services.map((s) => s.exampleProject).filter(Boolean));
  const featured = selected.slice(0, 3);

  return (
    <PageTransition>
      <JsonLd
        data={personJsonLd(
          site,
          services.map((s) => s.title),
        )}
      />

      <KashmirHero headline={["Graphic", "design from", "Kashmir"]} />
      <AboutHero name={site.name} />

      {/* The rest of the page in the openings' type: display serif headings, its sans for text. */}
      <div className="font-body [--font-display:var(--font-dm-sans),sans-serif] [--font-wide:var(--font-dm-serif),serif] [&_.font-wide]:font-normal [&_.font-wide]:normal-case [&_.font-wide]:tracking-[-0.01em] [&_.wide-label]:normal-case">
        <DesignIndex
          items={services.map((service) => {
            const example = examples.get(service.exampleProject);
            return {
              slug: service.slug,
              title: service.title,
              description: service.description,
              href: `/services#${service.slug}`,
              image: example?.cover,
            };
          })}
        />

        <ExperienceTimeline items={experience.items} years={experience.years} />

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
      </div>
    </PageTransition>
  );
}
