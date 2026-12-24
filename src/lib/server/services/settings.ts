import "server-only";

import type { SettingsDTO } from "@/lib/admin-types";
import { TAGS } from "@/lib/cache-tags";
import { settingsSchema } from "@/lib/validation/settings";

import { connectToDatabase } from "../db";
import { defaultSettings } from "../defaults";
import { type ISiteSettings, SiteSettingsModel } from "../models";
import { invalidate } from "../revalidate";
import { assertAllowedImage, cleanupUnusedAssets } from "./media";
import { imageAsset, imageDTO, iso, publicIdsOf } from "./serialize";

function toSettingsDTO(doc: ISiteSettings | null): SettingsDTO {
  if (!doc) return { ...defaultSettings(), updatedAt: null };
  return {
    siteName: doc.siteName,
    designerName: doc.designerName,
    profession: doc.profession,
    tagline: doc.tagline ?? "",
    description: doc.description ?? "",
    location: {
      city: doc.location?.city ?? "",
      region: doc.location?.region ?? "",
      country: doc.location?.country ?? "",
      countryCode: doc.location?.countryCode ?? "",
    },
    timezone: doc.timezone,
    email: doc.email ?? "",
    phone: doc.phone ?? "",
    whatsapp: doc.whatsapp ?? "",
    socialLinks: (doc.socialLinks ?? []).map(({ label, url }) => ({ label, url })),
    profileImage: imageDTO(doc.profileImage) as SettingsDTO["profileImage"],
    logo: imageDTO(doc.logo) as SettingsDTO["logo"],
    availabilityStatus: doc.availabilityStatus,
    seoDefaults: {
      title: doc.seoDefaults?.title ?? "",
      description: doc.seoDefaults?.description ?? "",
      ogImage: imageDTO(doc.seoDefaults?.ogImage) as SettingsDTO["profileImage"],
    },
    introduction: doc.introduction ?? "",
    bio: doc.bio ?? [],
    services: (doc.services ?? []).map(({ slug, title, description, exampleProject }) => ({
      slug,
      title,
      description,
      exampleProject: exampleProject ?? "",
    })),
    experience: (doc.experience ?? []).map(({ role, company, location, start, end, description, clients }) => ({
      role,
      company,
      location: location ?? "",
      start: start ?? "",
      end: end ?? "",
      description: description ?? "",
      clients: clients ?? "",
    })),
    selectedWorkLimit: doc.selectedWorkLimit ?? 6,
    updatedAt: iso(doc.updatedAt),
  };
}

/** The settings document. Until it exists, the defaults from the original static content. */
export async function getSettings(): Promise<SettingsDTO> {
  await connectToDatabase();
  return toSettingsDTO(await SiteSettingsModel.findOne({ key: "site" }).lean());
}

export async function getSelectedWorkLimit() {
  return (await getSettings()).selectedWorkLimit;
}

/**
 * Apply a partial update: the fields sent replace the stored ones and the
 * result is validated as a whole. The raw fields are merged before parsing on
 * purpose: a partial schema would fill every field it wasn't sent with its
 * default (Zod applies defaults inside `.partial()`), wiping them.
 */
export async function updateSettings(patch: unknown): Promise<SettingsDTO> {
  const changes = typeof patch === "object" && patch !== null && !Array.isArray(patch) ? patch : {};
  const current = await getSettings();
  // The schema drops fields it doesn't define, such as updatedAt.
  const next = settingsSchema.parse({ ...current, ...changes });

  assertAllowedImage(next.profileImage, "profileImage");
  assertAllowedImage(next.logo, "logo");
  assertAllowedImage(next.seoDefaults.ogImage, "seoDefaults.ogImage");

  const doc = await SiteSettingsModel.findOneAndUpdate(
    { key: "site" },
    {
      $set: {
        ...next,
        profileImage: next.profileImage ? imageAsset(next.profileImage, 0) : null,
        logo: next.logo ? imageAsset(next.logo, 0) : null,
        seoDefaults: {
          ...next.seoDefaults,
          ogImage: next.seoDefaults.ogImage ? imageAsset(next.seoDefaults.ogImage, 0) : null,
        },
      },
      $setOnInsert: { key: "site" },
    },
    { upsert: true, returnDocument: "after", runValidators: true },
  ).lean();

  const before = publicIdsOf(current.profileImage, current.logo, current.seoDefaults.ogImage);
  const after = new Set(publicIdsOf(next.profileImage, next.logo, next.seoDefaults.ogImage));
  await cleanupUnusedAssets(before.filter((id) => !after.has(id)));

  invalidate(TAGS.settings);
  return toSettingsDTO(doc);
}
