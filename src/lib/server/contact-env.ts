import "server-only";

import type { SettingsInput } from "@/lib/validation/settings";

/**
 * WhatsApp, Instagram and LinkedIn from the environment (see .env.example).
 * They fill in only what the dashboard leaves empty, so the dashboard still
 * wins once it is set. A malformed value is ignored with a warning rather
 * than putting a broken link on every page.
 */

const PROFILES = [
  { label: "Instagram", env: "INSTAGRAM_URL", hosts: ["instagram.com"] },
  { label: "LinkedIn", env: "LINKEDIN_URL", hosts: ["linkedin.com"] },
] as const;

function warn(name: string, value: string) {
  console.warn(`[contact-env] ignoring ${name}=${JSON.stringify(value)}: not a valid value.`);
}

/** Digits with country code, 8–15 long: "+91 98765 43210" → "919876543210". */
export function whatsappFromEnv(value = process.env.WHATSAPP_NUMBER?.trim() ?? "") {
  if (!value) return "";
  const digits = value.replace(/[\s()+-]/g, "");
  if (/^\d{8,15}$/.test(digits)) return digits;
  warn("WHATSAPP_NUMBER", value);
  return "";
}

/** An https link on the network's own domain without its query string, or "". */
export function profileFromEnv(name: string, hosts: readonly string[], value = process.env[name]?.trim() ?? "") {
  if (!value) return "";
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (url.protocol === "https:" && hosts.some((h) => host === h || host.endsWith(`.${h}`))) {
      // Share links carry tracking (?utm_…, ?igsh=…); the profile is the path alone.
      url.search = "";
      url.hash = "";
      return url.toString();
    }
  } catch {}
  warn(name, value);
  return "";
}

export function withEnvContacts(settings: SettingsInput): SettingsInput {
  const whatsapp = settings.whatsapp || whatsappFromEnv();
  const taken = new Set(settings.socialLinks.map((link) => link.label.toLowerCase()));
  const extra = PROFILES.filter((p) => !taken.has(p.label.toLowerCase()))
    .map((p) => ({ label: p.label, url: profileFromEnv(p.env, p.hosts) }))
    .filter((link) => link.url);
  if (whatsapp === settings.whatsapp && extra.length === 0) return settings;
  return { ...settings, whatsapp, socialLinks: [...settings.socialLinks, ...extra] };
}
