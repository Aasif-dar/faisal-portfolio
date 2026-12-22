import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";

import { ContactForm } from "@/components/contact/contact-form";
import { CopyEmail } from "@/components/shared/copy-email";
import { LocalTime } from "@/components/shared/local-time";
import { PageHero } from "@/components/shared/page-hero";
import { PageTransition } from "@/components/shared/page-transition";
import { ArrowLink } from "@/components/shared/pill-link";
import { Reveal } from "@/components/shared/reveal";
import { getSiteProfile } from "@/lib/data/site";
import { withArticle } from "@/lib/site-profile";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteProfile();
  return {
    title: "Contact",
    description: `Get in touch with ${site.name}, ${withArticle(site.role)}${site.location.short ? ` in ${site.location.short}` : ""}.`,
    alternates: { canonical: "/contact" },
  };
}

/**
 * Contact. Every channel shown is one set in the dashboard; nothing is filled
 * in on the designer's behalf. Each channel is a full-width row that lights up
 * on hover, then the place, local time and availability.
 */
export default async function ContactPage() {
  const site = await getSiteProfile();
  const rows = [
    ...site.channels.map((c) => ({
      key: c.kind,
      label: c.label,
      display: c.display,
      href: c.href,
      external: c.external,
    })),
    ...site.socials.map((s) => ({ key: s.label, label: "Social", display: s.label, href: s.href, external: true })),
  ];

  return (
    <PageTransition>
      <PageHero
        id="contact-title"
        label="Contact"
        meta={site.availability ?? site.location.short}
        lines={[
          "Let’s work",
          <span key="l2" className="block pl-[1.15em]">
            together.
          </span>,
        ]}
        intro="Tell me about your brand and what you need. I read every message and reply by email."
      />

      <section aria-labelledby="contact-form-title" className="page-container pt-[clamp(3rem,6vw,5.5rem)]">
        <Reveal className="grid-12 gap-y-6">
          <h2
            id="contact-form-title"
            className="wide-label col-span-4 pt-7 text-[clamp(0.9375rem,1.5vw,1.25rem)] font-bold md:col-span-3"
          >
            Write to me
          </h2>
          <div className="col-span-4 md:col-span-9">
            <ContactForm />
          </div>
        </Reveal>
      </section>

      <section aria-label="Ways to get in touch" className="page-container pt-[clamp(4rem,8vw,7rem)] pb-(--section-y)">
        {rows.length > 0 && (
          <ul className="border-t border-ink">
            {rows.map((row, i) => (
              <li key={row.key} className="group relative border-b border-rule">
                <Reveal delay={0.06 * i}>
                  {/* Ink line that sweeps across under the row on hover. */}
                  <span
                    aria-hidden
                    className="absolute inset-x-0 -bottom-px h-px origin-left scale-x-0 bg-ink transition-transform duration-1000 ease-out-expo group-hover:scale-x-100"
                  />
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-3 py-[clamp(1.5rem,3.2vw,2.75rem)]">
                    <span className="label w-24 shrink-0 text-graphite transition-colors duration-500 group-hover:text-signal-deep">
                      {row.label}
                    </span>
                    <a
                      href={row.href}
                      {...(row.external && { target: "_blank", rel: "noopener noreferrer" })}
                      data-cursor={row.key === "email" ? "Write" : "Open"}
                      className="flex min-w-0 flex-1 items-center justify-between gap-6 outline-offset-4"
                    >
                      <span className="min-w-0 font-wide text-[clamp(1.25rem,3.6vw,3.25rem)] leading-[1.05] font-extrabold tracking-[-0.025em] break-words transition-transform duration-700 ease-out-expo group-hover:translate-x-3">
                        {row.display}
                      </span>
                      <span
                        aria-hidden
                        className="grid size-[clamp(2.75rem,4vw,3.5rem)] shrink-0 place-items-center rounded-full border border-ink/20 transition-colors duration-500 ease-out-expo group-hover:border-signal group-hover:bg-signal"
                      >
                        <ArrowUpRight className="size-[42%] transition-transform duration-500 ease-out-expo group-hover:rotate-45" />
                      </span>
                      {row.external && <span className="sr-only"> (opens in a new tab)</span>}
                    </a>
                    {row.key === "email" && <CopyEmail email={site.email} className="max-md:ml-30" />}
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        )}

        <Reveal delay={0.1}>
          <dl className="mt-[clamp(3rem,6vw,5.5rem)] grid grid-cols-2 gap-y-8 md:grid-cols-4">
            {site.location.full && (
              <div>
                <dt className="label text-graphite">Based in</dt>
                <dd className="mt-2 font-medium">{site.location.full}</dd>
              </div>
            )}
            <div>
              <dt className="label text-graphite">Local time</dt>
              <dd className="mt-2 font-medium">
                <LocalTime /> {site.location.zoneLabel}
              </dd>
            </div>
            {site.availability && (
              <div>
                <dt className="label text-graphite">Availability</dt>
                <dd className="mt-2 flex items-center gap-2 font-medium">
                  <span aria-hidden className="size-2 animate-pulse rounded-full bg-live" />
                  {site.availability}
                </dd>
              </div>
            )}
            <div className="md:justify-self-end">
              <dt className="label text-graphite">Meanwhile</dt>
              <dd className="mt-1">
                <ArrowLink href="/work">See the work</ArrowLink>
              </dd>
            </div>
          </dl>
        </Reveal>
      </section>
    </PageTransition>
  );
}
