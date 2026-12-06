import type { Metadata } from "next";

import type { FanCard } from "@/components/home/card-fan";
import { PortfolioHero } from "@/components/home/portfolio-hero";
import { ProjectCards } from "@/components/home/project-cards";
import { JsonLd } from "@/components/shared/json-ld";
import { PageTransition } from "@/components/shared/page-transition";
import { getClients } from "@/lib/data/clients";
import { getProjects, getSelectedWork } from "@/lib/data/projects";
import { getServices, getSiteProfile } from "@/lib/data/site";
import { toCardProject } from "@/lib/project-view";
import { personJsonLd } from "@/lib/seo";
import type { Project } from "@/types";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

/**
 * Covers dealt round the hero wheel, left to right, in this order while they
 * are published; Faisal's portrait goes in the middle. If some are taken
 * down, other published work (selected work first) fills their places.
 */
const WHEEL = [
  "handa-bangles",
  "craft-india",
  "avora-mountain-resort",
  "cemtac",
  "perfect-vision",
  "miraas",
  "deli-france",
  "the-carpet-house",
  "travel-connection",
  "shahjee-emporium",
];

function wheelProjects(projects: Project[], selected: Project[]) {
  const bySlug = new Map(projects.map((p) => [p.slug, p]));
  const chosen = WHEEL.map((slug) => bySlug.get(slug)).filter((p) => p !== undefined);
  const others = [...selected, ...projects].filter((p) => !chosen.includes(p));
  return [...new Set([...chosen, ...others])].slice(0, WHEEL.length);
}

export default async function HomePage() {
  const [projects, selected, clients, site, services] = await Promise.all([
    getProjects(),
    getSelectedWork(),
    getClients(),
    getSiteProfile(),
    getServices(),
  ]);

  const covers: FanCard[] = wheelProjects(projects, selected).map((project) => ({
    href: `/work/${project.slug}`,
    label: project.title,
    image: project.cover,
  }));
  const middle = Math.floor(covers.length / 2);
  const cards: FanCard[] = site.portrait
    ? [
        ...covers.slice(0, middle),
        { href: "/about", label: `About ${site.fullName}`, image: site.portrait },
        ...covers.slice(middle),
      ]
    : covers;

  const boards = selected.map((project) =>
    toCardProject({
      slug: project.slug,
      title: project.title,
      format: project.format,
      summary: project.summary,
      pieces: project.gallery,
      categoryName: project.categoryName,
    }),
  );

  return (
    <PageTransition>
      <JsonLd data={personJsonLd(site, services.map((s) => s.title))} />
      <PortfolioHero intro={site.bio[0] || site.introduction} cards={cards} me={Boolean(site.portrait)} clients={clients} />
      {/* Nothing selected in the dashboard: the section is left out rather than shown empty. */}
      {boards.length > 0 && <ProjectCards projects={boards} total={projects.length} />}
    </PageTransition>
  );
}
