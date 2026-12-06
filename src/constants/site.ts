/**
 * Site-wide facts about Faisal, as first written. Only confirmed information
 * lives here.
 *
 * ─────────────────────────────────────────────────────────────────────────
 *  Once MongoDB is set up these are edited in the dashboard (Profile and
 *  Settings) and the public pages read them from there. This file seeds the
 *  settings (scripts/migrate-content.ts) and is what the site shows when no
 *  database is configured.
 *
 *  Contact details and social profiles are empty because none have been
 *  provided yet. Add them in the dashboard and every contact element on the
 *  site (header pill, menu, contact section, footer, structured data)
 *  appears automatically. An empty field stays hidden.
 * ─────────────────────────────────────────────────────────────────────────
 */

type SocialLink = { label: string; href: string };

type Site = {
  name: string;
  fullName: string;
  role: string;
  tagline: string;
  description: string;
  url: string;
  location: {
    city: string;
    region: string;
    country: string;
    /** ISO 3166-1 alpha-2, used in structured data. */
    countryCode: string;
    /** Compact form for labels. */
    short: string;
    /** IANA time zone for the live clock. */
    timeZone: string;
  };
  contact: {
    /** e.g. "name@example.com" */
    email: string;
    /** As it should be displayed, e.g. "+91 98765 43210". */
    phone: string;
    /** WhatsApp number, digits only with country code, e.g. "919876543210". */
    whatsapp: string;
  };
  /** e.g. { label: "Instagram", href: "https://www.instagram.com/…" } */
  socials: SocialLink[];
};

export const site: Site = {
  name: "Faisal",
  fullName: "Faisal",
  role: "Graphic Designer",
  tagline: "Making ideas impossible to ignore.",
  description: "Graphic designer from Srinagar, Kashmir, designing social media, posters and print for brands.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",

  location: {
    city: "Srinagar",
    region: "Kashmir",
    country: "India",
    countryCode: "IN",
    short: "Srinagar, Kashmir",
    timeZone: "Asia/Kolkata",
  },

  // PERSONALIZE: not provided yet.
  contact: {
    email: "",
    phone: "",
    whatsapp: "",
  },

  // PERSONALIZE: not provided yet.
  socials: [],
};
