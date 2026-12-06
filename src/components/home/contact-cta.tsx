import { ArrowUpRight } from "lucide-react";

import { RollText } from "@/components/navigation/roll-text";
import { CopyEmail } from "@/components/shared/copy-email";
import { LocalTime } from "@/components/shared/local-time";
import { Magnetic } from "@/components/shared/magnetic";
import { MaskReveal } from "@/components/shared/mask-reveal";
import { ArrowLink } from "@/components/shared/pill-link";
import { Reveal } from "@/components/shared/reveal";
import { getSiteProfile } from "@/lib/data/site";

/**
 * The signal-red closing section of the inner pages (#contact). Contact details
 * render only when they are set in the dashboard; until then it carries the
 * place, the local time and a way into the work.
 */
export async function ContactCta() {
  const site = await getSiteProfile();
  const { channels: contactChannels, primaryContact } = site;
  return (
    <section id="contact" data-surface="signal" aria-labelledby="contact-title" className="relative overflow-hidden">
      <div className="page-container section-y">
        <div className="label flex flex-wrap items-start justify-between gap-4">
          <p>
            (Contact)
            {site.availability && (
              <span className="ml-3 inline-flex items-center gap-2 align-middle">
                <span aria-hidden className="size-1.5 rounded-full bg-ink" />
                {site.availability}
              </span>
            )}
          </p>
          <p className="flex items-center gap-2">
            {site.location.short && (
              <>
                {site.location.short}
                <span aria-hidden className="h-px w-5 bg-current/40" />
              </>
            )}
            <LocalTime />
          </p>
        </div>

        <div className="mt-[clamp(3rem,8vw,7rem)] grid-12 items-end gap-y-10">
          <MaskReveal
            id="contact-title"
            as="h2"
            className="col-span-4 text-display-lg font-medium md:col-span-9"
            lines={[
              <em key="l1" className="font-serif font-normal tracking-[-0.02em]">
                Have an idea?
              </em>,
              "Let’s make it",
              "unmissable.",
            ]}
          />
          {primaryContact && (
            <div className="col-span-4 md:col-span-3 md:justify-self-end">
              <Magnetic strength={0.25}>
                <a
                  href={primaryContact.href}
                  {...(primaryContact.external && { target: "_blank", rel: "noopener noreferrer" })}
                  data-cursor="Write"
                  className="group relative grid size-[clamp(8.5rem,13vw,12.5rem)] place-items-center rounded-full bg-ink text-paper transition-transform duration-700 ease-out-expo hover:scale-[1.04]"
                >
                  <span className="flex flex-col items-center gap-2 text-center">
                    <ArrowUpRight
                      aria-hidden
                      className="size-6 transition-transform duration-500 ease-out-expo group-hover:rotate-45"
                    />
                    <span className="label">Start a project</span>
                    <span className="sr-only">
                      {" "}
                      by {primaryContact.label}
                      {primaryContact.external && " (opens in a new tab)"}
                    </span>
                  </span>
                </a>
              </Magnetic>
            </div>
          )}
        </div>

        <Reveal className="mt-[clamp(3.5rem,8vw,7rem)] grid-12 gap-y-9 border-t border-rule pt-6">
          {contactChannels.map((channel) => (
            <div
              key={channel.kind}
              className={channel.kind === "email" ? "col-span-4 md:col-span-6" : "col-span-2 md:col-span-3"}
            >
              <p className="label text-muted-surface">{channel.label}</p>
              <div className="mt-3 flex flex-wrap items-center gap-4">
                <a
                  href={channel.href}
                  {...(channel.external && { target: "_blank", rel: "noopener noreferrer" })}
                  className={
                    channel.kind === "email"
                      ? "text-title font-medium break-all underline decoration-ink/30 decoration-1 underline-offset-[0.2em] transition-[text-decoration-color] hover:decoration-ink"
                      : "inline-flex min-h-11 items-center text-[1.0625rem] font-medium"
                  }
                >
                  {channel.kind === "email" ? channel.display : <RollText>{channel.display}</RollText>}
                  {channel.external && <span className="sr-only"> (opens in a new tab)</span>}
                </a>
                {channel.kind === "email" && <CopyEmail email={site.email} />}
              </div>
            </div>
          ))}

          {site.socials.length > 0 && (
            <div className="col-span-2 md:col-span-3">
              <p className="label text-muted-surface">Elsewhere</p>
              <ul className="mt-3 space-y-1">
                {site.socials.map((social) => (
                  <li key={social.label}>
                    <a
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-9 items-center font-medium"
                    >
                      <RollText>{social.label}</RollText>
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {contactChannels.length === 0 && (
            <>
              {site.location.full && (
                <div className="col-span-4 md:col-span-6">
                  <p className="label text-muted-surface">Based in</p>
                  <p className="mt-3 text-title font-medium">{site.location.full}</p>
                </div>
              )}
              <div className="col-span-4 md:col-span-3 md:col-start-10 md:justify-self-end">
                <p className="label text-muted-surface">Meanwhile</p>
                <ArrowLink href="/work" className="mt-1">
                  See all projects
                </ArrowLink>
              </div>
            </>
          )}
        </Reveal>
      </div>
    </section>
  );
}
