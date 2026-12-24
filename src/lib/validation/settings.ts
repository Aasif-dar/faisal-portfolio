import { z } from "zod";

import { imageSchema, optionalText, SLUG_PATTERN, websiteSchema } from "./common";

export const AVAILABILITY_OPTIONS = [
  { value: "hidden", label: "Not shown" },
  { value: "available", label: "Available for new projects" },
  { value: "limited", label: "Limited availability" },
  { value: "unavailable", label: "Not taking new projects" },
] as const;

const availability = z.enum(["hidden", "available", "limited", "unavailable"]);

const socialLinkSchema = z.object({
  label: z.string().trim().min(1, { error: "Name the profile." }).max(40),
  url: websiteSchema.refine((v) => v !== "", { error: "Enter the profile address." }),
});

const serviceSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, { error: "Enter an anchor." })
    .max(80)
    .regex(SLUG_PATTERN, { error: "Use lowercase letters, numbers and hyphens." }),
  title: z.string().trim().min(1, { error: "Enter a title." }).max(80),
  description: z.string().trim().min(1, { error: "Enter one line about it." }).max(300),
  exampleProject: optionalText(140),
});

const experienceSchema = z.object({
  role: z.string().trim().min(1, { error: "Enter the role." }).max(80),
  company: z.string().trim().min(1, { error: "Enter the studio or company." }).max(80),
  location: optionalText(80),
  /** Optional: without it the site shows only “Present” or the end. */
  start: optionalText(20),
  /** Blank while it is the current role: the site shows “Present”. */
  end: optionalText(20),
  description: optionalText(300),
  /** Comma separated; each name shows as a pill. */
  clients: optionalText(400),
});

/** Flags the second and later items that repeat a key: they would collide on the site. */
function unique<T>(key: (item: T) => string, field: string, message: string) {
  return (items: T[], ctx: z.RefinementCtx) => {
    const seen = new Set<string>();
    items.forEach((item, i) => {
      const value = key(item).trim().toLowerCase();
      if (seen.has(value)) ctx.addIssue({ code: "custom", path: [i, field], message });
      seen.add(value);
    });
  };
}

/**
 * Everything editable on the Settings and Profile pages. PATCH accepts any
 * subset: it is merged into the stored settings, then the whole is parsed
 * here. (No `.partial()` version: Zod fills in defaults for missing keys.)
 */
export const settingsSchema = z.object({
  siteName: z.string().trim().min(1, { error: "Enter the site name." }).max(80),
  designerName: z.string().trim().min(1, { error: "Enter the designer's name." }).max(80),
  profession: z.string().trim().min(1, { error: "Enter the profession." }).max(80),
  tagline: optionalText(160),
  description: optionalText(320),
  location: z.object({
    city: optionalText(80),
    region: optionalText(80),
    country: optionalText(80),
    countryCode: z
      .string()
      .trim()
      .toUpperCase()
      .refine((v) => v === "" || /^[A-Z]{2}$/.test(v), { error: "Use a two-letter code, e.g. IN." })
      .default(""),
  }),
  timezone: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .refine(
      (tz) => {
        try {
          new Intl.DateTimeFormat("en", { timeZone: tz });
          return true;
        } catch {
          return false;
        }
      },
      { error: "Use an IANA time zone, e.g. Asia/Kolkata." },
    ),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .refine((v) => v === "" || z.email().safeParse(v).success, { error: "Enter a valid email address." })
    .default(""),
  phone: z
    .string()
    .trim()
    .max(32)
    .refine((v) => v === "" || /^\+?[\d\s()-]{6,}$/.test(v), { error: "Enter a phone number, e.g. +91 98765 43210." })
    .default(""),
  whatsapp: z
    .string()
    .trim()
    .max(20)
    .refine((v) => v === "" || /^\d{8,15}$/.test(v.replace(/\D/g, "")), {
      error: "Enter the number with country code, digits only.",
    })
    .transform((v) => v.replace(/\D/g, ""))
    .default(""),
  socialLinks: z
    .array(socialLinkSchema)
    .max(12)
    .superRefine(unique((link) => link.label, "label", "Another profile already has this name."))
    .default([]),
  profileImage: imageSchema.nullable().default(null),
  logo: imageSchema.nullable().default(null),
  availabilityStatus: availability.default("hidden"),
  seoDefaults: z.object({
    title: optionalText(120),
    description: optionalText(320),
    ogImage: imageSchema.nullable().default(null),
  }),
  introduction: optionalText(400),
  bio: z.array(z.string().trim().min(1).max(1200)).max(8).default([]),
  services: z
    .array(serviceSchema)
    .max(12)
    .superRefine(unique((service) => service.slug, "slug", "Another service already uses this anchor."))
    .default([]),
  experience: z.array(experienceSchema).max(12).default([]),
  selectedWorkLimit: z.number().int().min(1).max(12).default(6),
});

export type SettingsFormValues = z.input<typeof settingsSchema>;
export type SettingsInput = z.output<typeof settingsSchema>;
