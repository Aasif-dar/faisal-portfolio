import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { TAGS } from "@/lib/cache-tags";
import { withEnvContacts } from "@/lib/server/contact-env";
import { defaultSettings } from "@/lib/server/defaults";
import { databaseConfigured } from "@/lib/server/env";
import { getSettings } from "@/lib/server/services/settings";
import { buildSiteProfile, type SiteProfile } from "@/lib/site-profile";
import type { SettingsInput } from "@/lib/validation/settings";
import type { Service } from "@/types";

/**
 * The site settings as the public pages read them. Cached until the settings
 * change in the dashboard (which expires the "settings" tag), and refreshed
 * daily in case the database was edited some other way. Without a database
 * the site shows the original static facts.
 */
async function readSettings(): Promise<SettingsInput> {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.settings);
  return databaseConfigured() ? getSettings() : defaultSettings();
}

/** Name, role, location, contact details and bio, for every public page. */
export async function getSiteProfile(): Promise<SiteProfile> {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.settings);
  return buildSiteProfile(withEnvContacts(await readSettings()), new Date());
}

/** Services, in the order set in the dashboard. */
export async function getServices(): Promise<Service[]> {
  const settings = await readSettings();
  return settings.services.map(({ slug, title, description, exampleProject }) => ({
    slug,
    title,
    description,
    exampleProject,
  }));
}

/**
 * Roles held, in the order set in the dashboard (newest first), and whole
 * years since the earliest four-digit start year (0 when none is given).
 * Cached like the profile, so the year is read daily, not per request.
 */
export async function getExperience() {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.settings);
  const items = (await readSettings()).experience;
  const starts = items.map((r) => Number(r.start.match(/\d{4}/)?.[0])).filter(Boolean);
  const years = starts.length ? new Date().getFullYear() - Math.min(...starts) : 0;
  return { items, years };
}

/** How many projects the homepage's selected work shows at most. */
export async function getSelectedWorkLimit(): Promise<number> {
  return (await readSettings()).selectedWorkLimit;
}
