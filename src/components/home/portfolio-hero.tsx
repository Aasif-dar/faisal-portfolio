import type { Client } from "@/types";

import { CardFan, type FanCard } from "./card-fan";
import { ClientStrip } from "./client-strip";
import { HeroPlate } from "./hero-plate";

/**
 * Homepage section one: the presentation plate. Title plate and the wheel of
 * cards on one grey board, then the selected clients on a warm-white band
 * along its lower edge.
 */
export function PortfolioHero({
  intro,
  cards,
  me,
  clients,
}: {
  intro: string;
  cards: FanCard[];
  /** The wheel's middle card is the designer's portrait. */
  me: boolean;
  clients: Client[];
}) {
  return (
    <>
      <section aria-label="Introduction" className="relative overflow-x-clip bg-plate">
        <div className="page-container pt-[calc(var(--header-h)+clamp(1.5rem,3.2vw,3rem))]">
          <HeroPlate intro={intro} />
        </div>
        <div className="mt-[clamp(1.5rem,4.5vw,4.5rem)]">
          <CardFan cards={cards} me={me} />
        </div>
      </section>
      {clients.length > 0 && <ClientStrip clients={clients} />}
    </>
  );
}
