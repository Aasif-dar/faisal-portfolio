import Link from "next/link";

import { RollText } from "@/components/navigation/roll-text";
import { BackToTop } from "@/components/shared/back-to-top";
import { LocalTime } from "@/components/shared/local-time";
import { footerNav } from "@/constants/navigation";
import type { SiteProfile } from "@/lib/site-profile";
import { cn } from "@/lib/utils";

export function SiteFooter({ site }: { site: SiteProfile }) {
  const contactChannels = site.channels;
  const place = site.location.region || site.location.city || site.location.country;
  return (
    <footer data-surface="ink" className="relative overflow-hidden">
      <div className="page-container grid-12 gap-y-12 pt-[clamp(4rem,8vw,7rem)]">
        <div className="col-span-4 md:col-span-6 lg:col-span-5">
          <p className="max-w-[22ch] text-title font-medium">
            Graphic design{place && ` from ${place}`}, for brands that want to be{" "}
            <em className="font-serif font-normal tracking-normal">remembered.</em>
          </p>
          <BackToTop className="mt-9" />
        </div>

        <FooterColumn
          title="Sitemap"
          className={cn("col-span-2 md:col-span-2", site.socials.length ? "md:col-start-7" : "md:col-start-9")}
        >
          {footerNav.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="inline-flex min-h-9 items-center">
                <RollText>{item.label}</RollText>
              </Link>
            </li>
          ))}
        </FooterColumn>

        {site.socials.length > 0 && (
          <FooterColumn title="Social" className="col-span-2 md:col-span-2">
            {site.socials.map((social) => (
              <li key={social.label}>
                <a
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 items-center"
                >
                  <RollText>{social.label}</RollText>
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </FooterColumn>
        )}

        <FooterColumn title={contactChannels.length ? "Contact" : "Based in"} className="col-span-2 md:col-span-2">
          {contactChannels.map((channel) => (
            <li key={channel.kind}>
              <a
                href={channel.href}
                {...(channel.external && { target: "_blank", rel: "noopener noreferrer" })}
                className="inline-flex min-h-9 items-center break-all"
              >
                <RollText>{channel.kind === "whatsapp" ? "WhatsApp" : channel.display}</RollText>
                {channel.external && <span className="sr-only"> (opens in a new tab)</span>}
              </a>
            </li>
          ))}
          {site.location.short && <li className="flex min-h-9 items-center">{site.location.short}</li>}
          <li className="flex min-h-9 items-center gap-2 text-ash">
            <LocalTime /> {site.location.zoneLabel && <span>{site.location.zoneLabel}</span>}
          </li>
        </FooterColumn>
      </div>

      <div className="page-container mt-[clamp(3.5rem,8vw,7rem)]">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-t border-rule pt-4">
          <p className="label text-ash">
            &copy; {site.copyrightYear} {site.fullName}. All rights reserved.
          </p>
          <p className="label text-ash">
            {[site.role, [site.location.city, site.location.country].filter(Boolean).join(", ")].filter(Boolean).join(" — ")}
          </p>
        </div>
        {/* Oversized wordmark, edge to edge of the container, cropped by the page bottom. */}
        <div aria-hidden className="@container mt-[clamp(1rem,2.5vw,2.5rem)] select-none">
          <p className="mb-[-0.14em] text-center font-wide text-[22.4cqi] leading-[0.9] font-extrabold tracking-[-0.045em] uppercase">
            {site.name}
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <h2 className="label mb-4 text-ash">{title}</h2>
      <ul className="space-y-0.5 text-[0.9375rem]">{children}</ul>
    </div>
  );
}
