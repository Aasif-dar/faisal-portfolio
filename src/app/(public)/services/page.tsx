import type { Metadata } from "next";
import Link from "next/link";

import { StageReveal } from "@/components/portfolio/stage";
import { ContactCta } from "@/components/home/contact-cta";
import { PageHero } from "@/components/shared/page-hero";
import { PageTransition } from "@/components/shared/page-transition";
import { ArrowLink } from "@/components/shared/pill-link";
import { Reveal } from "@/components/shared/reveal";
import { getProjectsBySlugs } from "@/lib/data/projects";
import { getServices, getSiteProfile } from "@/lib/data/site";

export async function generateMetadata(): Promise<Metadata> {
  const [site, services] = await Promise.all([getSiteProfile(), getServices()]);
  const list = services.map((s) => s.title.toLowerCase()).join(", ");
  return {
    title: "Services",
    description: list ? `What ${site.name} designs: ${list}.` : `What ${site.name} designs.`,
    alternates: { canonical: "/services" },
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

export default async function ServicesPage() {
  const services = await getServices();
  const examples = await getProjectsBySlugs(services.map((s) => s.exampleProject).filter(Boolean));

  return (
    <PageTransition>
      <PageHero
        id="services-title"
        label="Services"
        meta={`${pad(services.length)} services`}
        size="md"
        lines={[
          "Design for",
          "brands that",
          "refuse to",
          <span key="l4" className="text-signal-deep">
            blend in.
          </span>,
        ]}
        intro={
          services.length > 0
            ? `${services.length} ${services.length === 1 ? "thing" : "things"} I design most${
                services.every((s) => examples.has(s.exampleProject))
                  ? ", each shown with real work from the portfolio."
                  : "."
              }`
            : undefined
        }
      />

      <section aria-label="Services" className="page-container pt-[clamp(3rem,6vw,5.5rem)] pb-(--section-y)">
        <ol>
          {services.map((service, i) => {
            const project = examples.get(service.exampleProject);
            return (
              <li
                key={service.slug}
                id={service.slug}
                className="grid-12 scroll-mt-[calc(var(--header-h)+1rem)] items-center gap-y-8 border-t border-rule py-[clamp(2.5rem,5vw,4.5rem)]"
              >
                <Reveal className="col-span-4 md:col-span-7">
                  <span className="label tabular text-signal-deep">{pad(i + 1)}</span>
                  <h2 className="mt-4 font-wide text-[clamp(1.75rem,3.8vw,3.5rem)] leading-[0.98] font-extrabold tracking-[-0.025em] uppercase">
                    {service.title}
                  </h2>
                  <p className="mt-5 max-w-[40ch] text-lead text-graphite">{service.description}</p>
                  {project && (
                    <ArrowLink href={`/work/${project.slug}`} className="mt-7">
                      {`See ${project.title}`}
                    </ArrowLink>
                  )}
                </Reveal>
                {project && (
                  <Link
                    href={`/work/${project.slug}`}
                    data-cursor="View"
                    aria-label={`${project.title}, example of ${service.title.toLowerCase()}`}
                    className="group col-span-4 md:col-span-4 md:col-start-9"
                  >
                    <StageReveal
                      images={project.gallery}
                      sizes="(min-width: 768px) 16vw, 55vw"
                      className="transition-transform duration-[1200ms] ease-out-expo group-hover:scale-[1.03]"
                    />
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </section>
      <ContactCta />
    </PageTransition>
  );
}
