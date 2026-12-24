import { site } from "@/constants/site";
import { about } from "@/content/about";
import { services } from "@/content/services";
import type { SettingsInput } from "@/lib/validation/settings";

/**
 * Site settings as written in the original static content. Used to seed the
 * settings document and as the value before it exists, so nothing new is
 * invented: these are the same confirmed facts the site showed before.
 */
export function defaultSettings(): SettingsInput {
  const portrait = about.portrait;
  return {
    siteName: site.name,
    designerName: site.fullName,
    profession: site.role,
    tagline: site.tagline,
    description: site.description,
    location: {
      city: site.location.city,
      region: site.location.region,
      country: site.location.country,
      countryCode: site.location.countryCode,
    },
    timezone: site.location.timeZone,
    email: site.contact.email,
    phone: site.contact.phone,
    whatsapp: site.contact.whatsapp,
    socialLinks: site.socials.map((s) => ({ label: s.label, url: s.href })),
    profileImage: {
      url: portrait.src,
      publicId: null,
      alt: portrait.alt,
      caption: "",
      width: portrait.width,
      height: portrait.height,
      ...(portrait.tone && { tone: portrait.tone }),
      displayOrder: 0,
    },
    logo: null,
    availabilityStatus: "hidden",
    seoDefaults: { title: "", description: "", ogImage: null },
    introduction: about.intro,
    bio: [...about.bio],
    services: services.map((s) => ({
      slug: s.slug,
      title: s.title,
      description: s.description,
      exampleProject: s.exampleProject,
    })),
    // No confirmed history in the original content: added from the dashboard.
    experience: [],
    selectedWorkLimit: 6,
  };
}
