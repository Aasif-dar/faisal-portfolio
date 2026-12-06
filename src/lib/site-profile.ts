import { toMediaImage } from "@/lib/project-view";
import type { SettingsInput } from "@/lib/validation/settings";
import type { MediaImage } from "@/types";

/**
 * Who the site is about, as the public pages show it: built from the site
 * settings (or the original static facts before there is a database). Empty
 * fields stay empty so the components can leave them out; nothing is filled
 * in on the designer's behalf.
 */

export type SocialLink = { label: string; href: string };

export type ContactChannel = {
  kind: "email" | "phone" | "whatsapp";
  label: string;
  display: string;
  href: string;
  external: boolean;
};

export type SiteProfile = {
  name: string;
  fullName: string;
  role: string;
  tagline: string;
  description: string;
  location: {
    city: string;
    region: string;
    country: string;
    /** ISO 3166-1 alpha-2, for structured data. */
    countryCode: string;
    /** "Srinagar, Kashmir": for labels. */
    short: string;
    /** "Srinagar, Kashmir, India". */
    full: string;
    /** IANA time zone for the live clock. */
    timeZone: string;
    /** Short name of the time zone, e.g. "IST". */
    zoneLabel: string;
  };
  email: string;
  /** Ways to get in touch that have real values, in display order. */
  channels: ContactChannel[];
  socials: SocialLink[];
  /** The main call to action: email first, then WhatsApp, phone, a social profile. */
  primaryContact: { label: string; href: string; external: boolean } | null;
  /** Shown only when set in the dashboard. */
  availability: string | null;
  introduction: string;
  bio: string[];
  portrait: MediaImage | null;
  seo: { title: string; description: string; image: MediaImage | null };
  copyrightYear: number;
};

const AVAILABILITY: Record<SettingsInput["availabilityStatus"], string | null> = {
  hidden: null,
  available: "Available for new projects",
  limited: "Limited availability",
  unavailable: "Not taking new projects",
};

const join = (...parts: string[]) => parts.filter(Boolean).join(", ");

/** "IST" rather than "GMT+5:30" where some English locale has a name for the zone. */
export function zoneLabel(timeZone: string, date: Date) {
  let fallback = "";
  for (const locale of ["en-US", "en-GB", "en-IN", "en-AU"]) {
    try {
      const name = new Intl.DateTimeFormat(locale, { timeZone, timeZoneName: "short" })
        .formatToParts(date)
        .find((part) => part.type === "timeZoneName")?.value;
      if (!name) continue;
      if (!/^(GMT|UTC)[+-]/.test(name)) return name;
      fallback ||= name;
    } catch {
      return "";
    }
  }
  return fallback;
}

function channelsOf(settings: Pick<SettingsInput, "email" | "phone" | "whatsapp">): ContactChannel[] {
  const channels: ContactChannel[] = [];
  if (settings.email) {
    channels.push({ kind: "email", label: "Email", display: settings.email, href: `mailto:${settings.email}`, external: false });
  }
  if (settings.phone) {
    channels.push({
      kind: "phone",
      label: "Phone",
      display: settings.phone,
      href: `tel:${settings.phone.replace(/[^\d+]/g, "")}`,
      external: false,
    });
  }
  if (settings.whatsapp) {
    channels.push({
      kind: "whatsapp",
      label: "WhatsApp",
      display: "Message on WhatsApp",
      href: `https://wa.me/${settings.whatsapp.replace(/\D/g, "")}`,
      external: true,
    });
  }
  return channels;
}

/** `now` decides the copyright year and the zone's name (summer time). */
export function buildSiteProfile(settings: SettingsInput, now: Date): SiteProfile {
  const { city, region, country, countryCode } = settings.location;
  const channels = channelsOf(settings);
  const socials = settings.socialLinks.map((link) => ({ label: link.label, href: link.url }));

  const first = (["email", "whatsapp", "phone"] as const)
    .map((kind) => channels.find((channel) => channel.kind === kind))
    .find(Boolean);
  const primaryContact = first
    ? { label: first.label, href: first.href, external: first.external }
    : socials[0]
      ? { label: socials[0].label, href: socials[0].href, external: true }
      : null;

  return {
    name: settings.siteName,
    fullName: settings.designerName,
    role: settings.profession,
    tagline: settings.tagline,
    description: settings.description,
    location: {
      city,
      region,
      country,
      countryCode,
      short: join(city, region) || country,
      full: join(city, region, country),
      timeZone: settings.timezone,
      zoneLabel: zoneLabel(settings.timezone, now),
    },
    email: settings.email,
    channels,
    socials,
    primaryContact,
    availability: AVAILABILITY[settings.availabilityStatus],
    introduction: settings.introduction,
    bio: settings.bio,
    portrait: settings.profileImage ? toMediaImage(settings.profileImage) : null,
    seo: {
      title: settings.seoDefaults.title,
      description: settings.seoDefaults.description,
      image: settings.seoDefaults.ogImage ? toMediaImage(settings.seoDefaults.ogImage) : null,
    },
    copyrightYear: now.getFullYear(),
  };
}

/** "a graphic designer", "an illustrator". */
export function withArticle(role: string) {
  const lower = role.toLowerCase();
  return `${/^[aeiou]/.test(lower) ? "an" : "a"} ${lower}`;
}
