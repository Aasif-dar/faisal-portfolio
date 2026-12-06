/**
 * Cache tags for the public site's cached reads. Admin mutations revalidate
 * these so changes show without a redeploy.
 */
export const TAGS = {
  projects: "projects",
  clients: "clients",
  categories: "categories",
  settings: "settings",
} as const;

export type CacheTag = (typeof TAGS)[keyof typeof TAGS];
