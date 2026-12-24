import type { Metadata } from "next";

import { PageLoader } from "@/components/layout/page-loader";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ContactDock } from "@/components/shared/contact-dock";
import { CursorFollower } from "@/components/shared/cursor-follower";
import { IntroController } from "@/components/shared/intro-controller";
import { Providers } from "@/components/shared/providers";
import { ScrollProgress } from "@/components/shared/scroll-progress";
import { SiteProvider } from "@/components/shared/site-context";
import { getSiteProfile } from "@/lib/data/site";
import { siteUrl } from "@/lib/seo";

/** Titles, description and sharing image for the public pages, from the site settings. */
export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteProfile();
  const title = site.seo.title || `${site.name} — ${site.role}`;
  const description = site.seo.description || site.description || undefined;
  const image = site.seo.image;
  const images = image ? [{ url: image.src, width: image.width, height: image.height, alt: image.alt }] : undefined;

  return {
    metadataBase: new URL(siteUrl),
    // absolute: the root layout's template (for the dashboard) must not apply here.
    title: { absolute: title, template: `%s — ${site.name}` },
    description,
    applicationName: site.name,
    authors: [{ name: site.fullName }],
    creator: site.fullName,
    openGraph: { type: "website", siteName: site.name, title, description, locale: "en_US", images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default async function PublicLayout({ children }: LayoutProps<"/">) {
  const site = await getSiteProfile();
  return (
    <Providers>
      <SiteProvider value={site}>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <PageLoader name={site.name} year={site.copyrightYear} />
        <IntroController />
        <ScrollProgress />
        <SiteHeader />
        <main id="main" tabIndex={-1} className="outline-none">
          {children}
        </main>
        <SiteFooter site={site} />
        <ContactDock />
        <CursorFollower />
      </SiteProvider>
    </Providers>
  );
}
