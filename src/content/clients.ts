import type { Client } from "@/types";

import logos from "./clients.json";

/**
 * Brands from the portfolio, shown as the "Selected clients" strip.
 *
 * Every logo is cut from Faisal's own artwork for that brand by
 * scripts/extract-logos.mjs (nothing redrawn, nothing sourced elsewhere).
 * Brands whose posts carry another company's logo as the advertiser, like the
 * Kömmerling posts for a local dealer, are left out so no relationship is
 * implied that the work doesn't show.
 */
type LogoKey = keyof typeof logos;

const client = (slug: LogoKey, name: string, project: string): Client => ({
  slug,
  name,
  logo: logos[slug],
  project,
});

export const clients: Client[] = [
  client("miraas", "Miraas", "miraas"),
  client("cemtac", "Cemtac Cements", "cemtac"),
  client("perfect-vision", "Perfect Vision", "perfect-vision"),
  client("travel-connection", "Travel Connection", "travel-connection"),
  client("shahjee-emporium", "Shahjee", "shahjee-emporium"),
  client("brixley", "Brixley", "brixley"),
  client("ujala-cygnus", "Ujala Cygnus Hospitals", "ujala-cygnus-amandeep"),
  client("craft-india", "Craft India", "craft-india"),
  client("aw-designs", "AW Designs", "aw-designs"),
  client("jamkash", "Jamkash Vehicleades", "jamkash-vehicleades"),
  client("walnut-tree", "Walnut Tree", "walnut-tree"),
  client("deli-france", "Deli France", "deli-france"),
];
