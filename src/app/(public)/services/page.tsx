import type { Metadata } from "next";
import Link from "next/link";

import { ArtworkMount, type MountLayouts } from "@/components/portfolio/artwork-mount";
import { MaskReveal } from "@/components/shared/mask-reveal";
import { ContactCta } from "@/components/home/contact-cta";
import { PageTransition } from "@/components/shared/page-transition";
import { ArrowLink } from "@/components/shared/pill-link";
import { Reveal } from "@/components/shared/reveal";
import { getProjectsBySlugs } from "@/lib/data/projects";
import { getServices, getSiteProfile } from "@/lib/data/site";
import type { Project } from "@/types";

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

/** Landscape mount showing as many of the example's pieces as fit comfortably. */
function layoutsFor(project: Project): MountLayouts {
  const ratio = project.gallery[0].width / project.gallery[0].height;
  const count = ratio < 0.45 ? 4 : ratio < 0.65 ? 1 : Math.min(2, project.gallery.length);
  return {
    base: { ratio: 4 / 3, count, pad: 0.08, vw: 90 },
    md: { ratio: 4 / 3, count, pad: 0.08, vw: 40 },
  };
}

export default async function ServicesPage() {
  const services = await getServices();
  const examples = await getProjectsBySlugs(services.map((s) => s.exampleProject).filter(Boolean));

  return (
    <PageTransition>
      <section aria-labelledby="services-title" className="page-container pt-[calc(var(--header-h)+clamp(2.5rem,7vw,6rem))]">
        <header className="grid-12 items-end gap-y-8">
          <p className="label col-span-4 text-graphite md:col-span-12">(Services)</p>
          <MaskReveal
            id="services-title"
            as="h1"
            className="col-span-4 text-display-lg font-medium md:col-span-9"
            lines={[
              "Design for brands",
              <span key="l2">
                that refuse to <em className="font-serif font-normal tracking-[-0.02em] text-signal-deep">blend in.</em>
              </span>,
            ]}
          />
          {services.length > 0 && (
            <Reveal className="col-span-4 md:col-span-3">
              <p className="text-graphite">
                {services.length} {services.length === 1 ? "thing" : "things"} I design most
                {services.every((s) => examples.has(s.exampleProject))
                  ? ", each shown with real work from the portfolio."
                  : "."}
              </p>
            </Reveal>
          )}
        </header>
      </section>

      <section aria-label="Services" className="page-container section-y">
        <ol>
          {services.map((service, i) => {
            const project = examples.get(service.exampleProject);
            return (
              <li
                key={service.slug}
                id={service.slug}
                className="grid-12 scroll-mt-[calc(var(--header-h)+1rem)] gap-y-8 border-t border-rule py-[clamp(2rem,4.5vw,4rem)]"
              >
                <span className="label col-span-4 tabular text-graphite md:col-span-1">{pad(i + 1)}</span>
                <div className="col-span-4 md:col-span-5">
                  <h2 className="text-display-sm font-medium">{service.title}</h2>
                  <p className="mt-4 max-w-[34ch] text-lead text-graphite">{service.description}</p>
                  {project && (
                    <ArrowLink href={`/work/${project.slug}`} className="mt-6">
                      {`See ${project.title}`}
                    </ArrowLink>
                  )}
                </div>
                {project && (
                  <Link
                    href={`/work/${project.slug}`}
                    data-cursor="View"
                    aria-label={`${project.title}, example of ${service.title.toLowerCase()}`}
                    className="group col-span-4 md:col-span-5 md:col-start-8"
                  >
                    <ArtworkMount images={project.gallery} layouts={layoutsFor(project)} parallax={2} />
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
