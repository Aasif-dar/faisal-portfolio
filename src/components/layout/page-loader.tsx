/**
 * First-visit loader. Pure CSS: shown only when html[data-intro="play"] (set
 * by an inline script on the first page view of a session), it counts to 100
 * and wipes upward. Hidden entirely for reduced motion and for return visits.
 */
export function PageLoader({ name, year }: { name: string; year: number }) {
  return (
    <div
      aria-hidden
      className="loader fixed inset-0 z-95 flex-col justify-between bg-ink p-(--page-x) py-8 text-paper"
    >
      <div className="label flex items-center justify-between text-ash">
        <span>{name} — Portfolio</span>
        <span>&copy; {year}</span>
      </div>

      <p className="loader-count tabular text-[clamp(5rem,22vw,20rem)] leading-[0.8] font-medium tracking-[-0.06em]" />

      <div className="h-px w-full bg-paper/15">
        <div className="loader-bar h-px w-full bg-signal" />
      </div>
    </div>
  );
}
