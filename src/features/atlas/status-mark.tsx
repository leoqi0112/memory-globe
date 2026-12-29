import { STAR } from "../globe/marks";

/** Told apart by shape as well as colour: a dot for visited, a star for the wishlist, both together, or a speck. */
export function StatusMark({ visited, wished }: { visited: boolean; wished: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className="size-5 shrink-0 self-center overflow-visible" aria-hidden="true">
      {wished && (
        <path
          d={STAR}
          strokeWidth="2.5"
          strokeLinejoin="round"
          className={`fill-wished stroke-ink [paint-order:stroke] ${visited ? "origin-center scale-120" : ""}`}
        />
      )}
      {visited && (
        <circle
          cx="8"
          cy="8.5"
          r={wished ? 2.6 : 4.75}
          strokeWidth={wished ? 0 : 1.25}
          className="fill-visited stroke-ink"
        />
      )}
      {!visited && !wished && <circle cx="8" cy="8" r="2" strokeWidth="1.25" className="fill-paper stroke-muted" />}
    </svg>
  );
}
