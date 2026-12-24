"use client";

import dynamic from "next/dynamic";

import { PigmentExperienceLedger } from "./pigment-ledger";

type Role = {
  role: string;
  company: string;
  location: string;
  start: string;
  end: string;
  description: string;
  clients: string;
};

// three.js is large: load the scene in the browser only, when the section renders.
const ExperienceCapsule = dynamic(() => import("./experience-capsule").then((m) => m.ExperienceCapsule), {
  ssr: false,
  loading: () => <div className="h-full w-full rounded-[clamp(1.5rem,3vw,2.5rem)] bg-paper-deep/60" />,
});

/** "2024 – Present", "2021 – 2023" or "Ongoing", from the dashboard's free-text dates. */
function period({ start, end }: Role) {
  if (start) return `${start} – ${end || "Present"}`;
  return end || "Ongoing";
}

/** Up to two letters for a coin face: "OA" for Oasis Ascend, "F" for Freelance. */
function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

// Coins alternate ink and signal; the last to drop (the newest role) is signal.
const COIN = ["#111110", "#e04a30"];

/**
 * Roles held, as coins dropping into a glass capsule that seals into a
 * ticket, beside the list of roles and their clients as pills.
 * Renders nothing when no roles are set in the dashboard.
 */
export function ExperienceTimeline({ items, years }: { items: Role[]; years: number }) {
  if (items.length === 0) return null;

  // The capsule drops oldest first, so the newest role lands on top.
  const oldestFirst = [...items].reverse();
  const current = items.filter((r) => !r.end);
  const since = items
    .map((r) => r.start.match(/\d{4}/)?.[0])
    .filter(Boolean)
    .sort()[0];
  const roles = [...new Set(items.map((r) => r.role))].join(" · ");

  return (
    <section aria-labelledby="experience-title" className="bg-paper py-[clamp(5rem,11vw,10rem)] text-ink">
      <div className="page-x">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div>
            <p className="flex items-center gap-3 text-[0.8125rem] font-medium tracking-[0.18em] text-graphite uppercase">
              <span className="size-2 rounded-full bg-signal" />
              Experience
            </p>
            <h2
              id="experience-title"
              className="mt-5 pr-[0.12em] font-editorial text-[clamp(3rem,8vw,9rem)] leading-[0.95] tracking-[-0.02em]"
            >
              Where I’ve <span className="text-signal italic">worked</span>
            </h2>
          </div>
          {years > 0 && (
            <p className="mb-3 max-w-[26ch] text-[clamp(1rem,1.1vw,1.1875rem)] leading-relaxed text-graphite">
              {years}+ years in graphic design{since ? `, since ${since}` : ""}.
            </p>
          )}
        </div>

        <div className="mt-[clamp(2.5rem,5vw,4.5rem)] grid items-center gap-x-[clamp(2rem,4vw,4.5rem)] gap-y-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
          <div aria-hidden className="h-[clamp(28rem,62svh,40rem)]">
            <ExperienceCapsule
              className="h-full rounded-[clamp(1.5rem,3vw,2.5rem)]"
              items={oldestFirst.map((r, i) => ({
                title: r.company,
                subtitle: r.role,
                meta: period(r),
                initials: initials(r.company),
                color: COIN[(i + oldestFirst.length + 1) % 2],
              }))}
              packingLabel="Packing the experience…"
              sealingLabel="Sealing the capsule…"
              summary={{
                eyebrow: "Experience · sealed",
                title: years > 0 ? `${years}+ years` : `${items.length} roles`,
                subtitle: roles,
                stat: `${items.length} ${items.length === 1 ? "chapter" : "chapters"}${since ? ` · ${since} → today` : ""}`,
                highlight: current.length ? `Now: ${current.map((r) => r.company).join(" & ")}` : undefined,
              }}
              fallback={
                <PigmentExperienceLedger
                  heading=""
                  items={items.map((r) => ({ company: r.company, role: r.role, years: period(r) }))}
                  colors={["#d63e24", "#e8573a", "#f6b39a"]}
                  background="var(--color-paper)"
                  ink="var(--color-ink)"
                  fontFamily="var(--font-editorial)"
                  uppercase={false}
                  defaultOpen={null}
                />
              }
            />
          </div>

          <ol className="divide-y divide-ink/12 border-y border-ink/12">
            {items.map((r, i) => {
              const clients = [
                ...new Set(
                  r.clients
                    .split(",")
                    .map((c) => c.trim())
                    .filter(Boolean),
                ),
              ];
              return (
                <li key={i} className="py-[clamp(1.75rem,2.6vw,2.5rem)]">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                    <h3 className="font-editorial text-[clamp(2rem,3vw,3rem)] leading-none tracking-[-0.01em]">
                      {r.company}
                    </h3>
                    <p className="flex items-center gap-2 text-[0.8125rem] font-medium tracking-[0.14em] text-graphite uppercase tabular-nums">
                      {!r.end && <span className="size-1.5 rounded-full bg-signal" aria-hidden />}
                      {period(r)}
                    </p>
                  </div>
                  <p className="mt-3 text-[clamp(1rem,1.05vw,1.125rem)] text-graphite">
                    {r.role}
                    {r.location ? ` · ${r.location}` : ""}
                  </p>
                  {r.description && (
                    <p className="mt-3 max-w-[52ch] text-[0.9375rem] leading-relaxed text-ink/80">{r.description}</p>
                  )}
                  {clients.length > 0 && (
                    <ul aria-label={`Clients at ${r.company}`} className="mt-6 flex flex-wrap gap-2">
                      {clients.map((c) => (
                        <li
                          key={c}
                          className="rounded-full border border-ink/15 bg-white/50 px-4 py-2 text-[0.875rem] leading-none text-ink"
                        >
                          {c}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
