import { ServicesIndex } from "@/components/home/services-index";
import { MaskReveal } from "@/components/shared/mask-reveal";
import { ArrowLink } from "@/components/shared/pill-link";
import type { MediaImage, Service } from "@/types";

export function ServicesSection({
  services,
  previews,
}: {
  services: Service[];
  previews: Record<string, MediaImage>;
}) {
  return (
    <section data-surface="ink" aria-labelledby="services-title" className="section-y">
      <div className="page-container">
        <header className="grid-12 mb-[clamp(3rem,7vw,7rem)] gap-y-8">
          <p className="label text-muted-surface col-span-4 md:col-span-3 md:pt-[1.1em]">(02) — Services</p>
          <MaskReveal
            id="services-title"
            as="h2"
            className="col-span-4 text-display-md font-medium md:col-span-9"
            lines={[
              "Design for brands",
              <span key="l2">
                that refuse to <em className="font-serif font-normal tracking-[-0.02em] text-signal">blend in.</em>
              </span>,
            ]}
          />
        </header>

        <ServicesIndex services={services} previews={previews} />

        <div className="mt-[clamp(2rem,4vw,3.5rem)] flex justify-end">
          <ArrowLink href="/services">All services</ArrowLink>
        </div>
      </div>
    </section>
  );
}
