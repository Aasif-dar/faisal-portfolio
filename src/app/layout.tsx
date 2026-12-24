import type { Metadata, Viewport } from "next";
import { DM_Sans, DM_Serif_Display, Instrument_Serif, Space_Grotesk, Unbounded } from "next/font/google";

import { Analytics } from "@vercel/analytics/next";

import { InlineScript } from "@/components/shared/inline-script";
import { site } from "@/constants/site";

import "./globals.css";

/* Display + UI + body: a grotesk with character. */
const grotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-grotesk",
  display: "swap",
});

/* Wide titling: the extended caps of the homepage hero, project cards and wordmark. */
const unbounded = Unbounded({
  subsets: ["latin"],
  variable: "--font-unbounded",
  display: "swap",
});

/* Editorial accents: condensed display serif, mostly in italic. */
const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

/* Editorial pair of the homepage and About openings: display serif + its sans. */
const dmSerif = DM_Serif_Display({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-dm-serif",
  display: "swap",
});
const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — ${site.role}`,
    template: `%s — ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  authors: [{ name: site.fullName }],
  creator: site.fullName,
  openGraph: {
    type: "website",
    siteName: site.name,
    title: `${site.name} — ${site.role}`,
    description: site.description,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} — ${site.role}`,
    description: site.description,
  },
};

export const viewport: Viewport = {
  themeColor: "#ecebe7",
  colorScheme: "light",
};

/**
 * Runs before first paint: decides whether this page view plays the intro
 * (first view of the session, motion allowed) or skips straight to content.
 */
const introScript = `(function(){var d=document.documentElement;try{if(matchMedia("(prefers-reduced-motion: reduce)").matches||sessionStorage.getItem("fs:intro")){d.dataset.intro="done"}else{d.dataset.intro="play";sessionStorage.setItem("fs:intro","1")}}catch(e){d.dataset.intro="done"}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${grotesk.variable} ${unbounded.variable} ${instrument.variable} ${dmSerif.variable} ${dmSans.variable}`}
      suppressHydrationWarning
    >
      <head>
        <InlineScript html={introScript} />
      </head>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
