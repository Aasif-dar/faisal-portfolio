import type { Metadata } from "next";

import { type IndexProject, WorkIndex } from "@/components/portfolio/work-index";
import { ContactCta } from "@/components/home/contact-cta";
import { PageTransition } from "@/components/shared/page-transition";
import { PageHero } from "@/components/shared/page-hero";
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
      <PageHero
        id="work-title"
        label="Work"
        meta={`${String(projects.length).padStart(2, "0")} projects`}
        lines={[
          "All",
          <span key="l2" className="block pl-[1.15em]">
            work
          </span>,
        ]}
        intro="Every project, grouped by brand: social media, posters and print for fashion and craft, healthcare, hospitality, property and more."
      />
      <section aria-labelledby="work-title" className="page-container pt-[clamp(2.5rem,5vw,4.5rem)] pb-(--section-y)">
        <WorkIndex projects={items} categories={categories} />
      </section>
      <ContactCta />
    </PageTransition>
  );
}
