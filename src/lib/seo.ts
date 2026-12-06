import { site as staticSite } from "@/constants/site";
import type { SiteProfile } from "@/lib/site-profile";

/** The public address of the site, for canonical URLs and structured data. */
export const siteUrl = staticSite.url;

/** An absolute URL for a path on this site; absolute URLs (Cloudinary) pass through. */
export const absoluteUrl = (pathOrUrl: string) => new URL(pathOrUrl, siteUrl).toString();

/** schema.org Person for the designer. Only fields with real values are included. */
export function personJsonLd(site: SiteProfile, knowsAbout: string[] = []) {
  const { city, region, countryCode } = site.location;
  const address = {
    ...(city && { addressLocality: city }),
    ...(region && { addressRegion: region }),
    ...(countryCode && { addressCountry: countryCode }),
  };
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: site.fullName,
    jobTitle: site.role,
    url: siteUrl,
    ...(site.description && { description: site.description }),
    ...(site.portrait && { image: absoluteUrl(site.portrait.src) }),
    ...(Object.keys(address).length > 0 && { address: { "@type": "PostalAddress", ...address } }),
    ...(site.email && { email: `mailto:${site.email}` }),
    ...(site.socials.length > 0 && { sameAs: site.socials.map((s) => s.href) }),
    ...(knowsAbout.length > 0 && { knowsAbout }),
  };
}
