"use client";

import { createContext, type ReactNode, use } from "react";

import type { SiteProfile } from "@/lib/site-profile";

const SiteContext = createContext<SiteProfile | null>(null);

/** Hands the site settings, read once on the server, to the public site's client components. */
export function SiteProvider({ value, children }: { value: SiteProfile; children: ReactNode }) {
  return <SiteContext value={value}>{children}</SiteContext>;
}

export function useSite(): SiteProfile {
  const site = use(SiteContext);
  if (!site) throw new Error("useSite() must be used inside <SiteProvider>.");
  return site;
}
