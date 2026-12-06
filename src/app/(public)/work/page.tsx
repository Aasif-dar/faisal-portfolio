import type { Metadata } from "next";

import { type IndexProject, WorkIndex } from "@/components/portfolio/work-index";
import { MaskReveal } from "@/components/shared/mask-reveal";
import { ContactCta } from "@/components/home/contact-cta";
import { PageTransition } from "@/components/shared/page-transition";
import { Reveal } from "@/components/shared/reveal";
import { getCategories, getProjects } from "@/lib/data/projects";
import { getSiteProfile } from "@/lib/data/site";
import { withArticle } from "@/lib/site-profile";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteProfile();
  return {
    title: "Work",
    description: `Social media, posters and print by ${site.name}, ${withArticle(site.role)}${site.location.short ? ` in ${site.location.short}` : ""}.`,
    alternates: { canonical: "/work" },
  };
}

export default async function WorkPage() {
  const [projects, categories] = await Promise.all([getProjects(), getCategories()]);

  // Only what a card needs crosses to the client.
  const items: IndexProject[] = projects.map((p) => ({
    slug: p.slug,
    title: p.title,
    category: p.category,
    categoryLabel: p.categoryName,
    order: p.order,
    gallery: p.gallery.slice(0, 3),
  }));

  return (
    <PageTransition>
      <section aria-labelledby="work-title" className="page-container pt-[calc(var(--header-h)+clamp(2.5rem,7vw,6rem))] pb-(--section-y)">
        <header className="grid-12 mb-[clamp(2.5rem,5vw,4.5rem)] items-end gap-y-8">
          <p className="label col-span-4 text-graphite md:col-span-12">
            (Index) — <span className="tabular">{String(projects.length).padStart(2, "0")}</span> projects
          </p>
          <MaskReveal
            id="work-title"
            as="h1"
            className="col-span-4 text-display-lg font-medium md:col-span-8"
            lines={[
              "All",
              <em key="work" className="pl-[0.9em] font-serif font-normal tracking-[-0.02em]">
                work
              </em>,
            ]}
          />
          <Reveal className="col-span-4 md:col-span-4 md:col-start-9 lg:col-span-3 lg:col-start-10">
            <p className="text-graphite">
              Every project, grouped by brand: social media, posters and print for fashion and craft, healthcare,
              hospitality, property and more.
            </p>
          </Reveal>
        </header>

        <WorkIndex projects={items} categories={categories} />
      </section>
      <ContactCta />
    </PageTransition>
  );
}
