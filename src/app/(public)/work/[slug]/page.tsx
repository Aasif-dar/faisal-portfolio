import { ArrowLeft, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ContactCta } from "@/components/home/contact-cta";
import { ArtworkMount } from "@/components/portfolio/artwork-mount";
import { ProjectArticle } from "@/components/portfolio/project-article";
import { JsonLd } from "@/components/shared/json-ld";
import { PageTransition } from "@/components/shared/page-transition";
import { getProjectBySlug, getProjectNeighbours, getProjects } from "@/lib/data/projects";
import { getSiteProfile } from "@/lib/data/site";
import { projectFacts } from "@/lib/project-view";
import { absoluteUrl } from "@/lib/seo";
import { withArticle } from "@/lib/site-profile";

export async function generateStaticParams() {
  const projects = await getProjects();
  // Cache Components needs at least one entry. With nothing published, it is a 404 like any unknown slug.
  return projects.length ? projects.map((p) => ({ slug: p.slug })) : [{ slug: "none" }];
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [project, site] = await Promise.all([getProjectBySlug(slug), getSiteProfile()]);
  if (!project) return { title: "Page not found", robots: { index: false } };

  const made = project.format ? `${project.format.toLowerCase()} designed` : "Designed";
  const where = site.location.short ? ` in ${site.location.short}` : "";
  const description =
    project.seo?.description ||
    project.summary ||
    `${project.title}: ${made} by ${site.name}, ${withArticle(site.role)}${where}.`;
  const title = project.seo?.title || project.title;

  return {
    title,
    description,
    alternates: { canonical: `/work/${project.slug}` },
    openGraph: {
      title: `${title} — ${site.name}`,
      description,
      images: [{ url: project.cover.src, width: project.cover.width, height: project.cover.height, alt: project.cover.alt }],
    },
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * The slug is read inside Suspense, so every project page shares one
 * prefetched shell (header, contact section) and only the project streams in.
 */
export default function ProjectPage({ params }: PageProps<"/work/[slug]">) {
  return (
    <PageTransition>
      <Suspense fallback={<ProjectFallback />}>
        <Project params={params} />
      </Suspense>
      <ContactCta />
    </PageTransition>
  );
}

/** Same frame as the article's header, so nothing jumps when the project arrives. */
function ProjectFallback() {
  return (
    <div aria-busy="true" aria-label="Loading the project" className="min-h-svh">
      <div className="page-container pt-[calc(var(--header-h)+clamp(2rem,5vw,4.5rem))]">
        <div className="label flex items-center justify-between gap-4 text-graphite">
          <Link href="/work" className="-ml-1 inline-flex min-h-11 items-center gap-2 px-1 text-ink">
            <ArrowLeft aria-hidden className="size-4" />
            All work
          </Link>
        </div>
        <div className="mt-[clamp(1.5rem,4vw,3.5rem)] h-[1.9em] max-w-[8ch] rounded-sm bg-ink/5 text-display-lg" />
        <div className="mt-[clamp(2rem,4vw,3.5rem)] h-16 border-t border-rule" />
      </div>
    </div>
  );
}

async function Project({ params }: { params: PageProps<"/work/[slug]">["params"] }) {
  const { slug } = await params;
  const [project, neighbours, site] = await Promise.all([
    getProjectBySlug(slug),
    getProjectNeighbours(slug),
    getSiteProfile(),
  ]);
  if (!project || !neighbours) notFound();

  const { index, total, next } = neighbours;
  // Only confirmed facts: empty ones are left out.
  const facts = projectFacts({
    categoryName: project.categoryName,
    format: project.format,
    pieces: project.gallery.length,
    client: project.client,
    year: project.year,
    tools: project.tools,
  });
  const nextCount = next.gallery[0].width / next.gallery[0].height < 0.45 ? 3 : 1;

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CreativeWork",
          name: project.title,
          ...(project.format && { genre: project.format }),
          url: absoluteUrl(`/work/${project.slug}`),
          image: project.gallery.map((img) => absoluteUrl(img.src)),
          creator: { "@type": "Person", name: site.fullName, jobTitle: site.role },
          ...((project.summary || project.description) && { description: project.summary || project.description }),
          ...(project.year && { dateCreated: String(project.year) }),
        }}
      />

      <ProjectArticle
        title={project.title}
        facts={facts}
        summary={project.summary}
        description={project.description}
        gallery={project.gallery}
        position={{ index, total }}
      />

      {next.slug !== project.slug && (
        <nav aria-label="Next project" className="page-container section-y">
          <Link
            href={`/work/${next.slug}`}
            data-cursor="Next"
            className="group grid-12 items-end gap-y-8 border-t border-rule pt-5"
          >
            <div className="col-span-4 md:col-span-7">
              <p className="label text-graphite">
                Next project <span className="tabular">({pad(((index + 1) % total) + 1)}/{pad(total)})</span>
              </p>
              <p className="mt-6 flex flex-wrap items-end gap-x-[0.25em] text-display-md font-medium">
                <span>{next.title}</span>
                <span className="mb-[0.1em] grid size-[0.6em] place-items-center rounded-full bg-ink text-paper transition-colors duration-500 group-hover:bg-signal group-hover:text-ink">
                  <ArrowUpRight
                    aria-hidden
                    className="size-[0.32em] transition-transform duration-500 ease-out-expo group-hover:rotate-45"
                  />
                </span>
              </p>
              {next.categoryName && <p className="label mt-4 text-graphite">{next.categoryName}</p>}
            </div>
            <div className="col-span-3 md:col-span-4 md:col-start-9">
              <ArtworkMount
                images={next.gallery}
                layouts={{
                  base: { ratio: 4 / 5, count: nextCount, vw: 70 },
                  md: { ratio: 4 / 5, count: nextCount, vw: 30 },
                }}
              />
            </div>
          </Link>
        </nav>
      )}
    </>
  );
}
