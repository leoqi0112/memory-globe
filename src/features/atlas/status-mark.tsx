/** Told apart by shape as well as colour: a dot for visited, a ring for the wishlist, both together, or a speck. */
export function StatusMark({ visited, wished }: { visited: boolean; wished: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className="size-4 shrink-0" aria-hidden="true">
      {wished && (
        <circle cx="8" cy="8" r={visited ? 6.75 : 4.25} fill="none" strokeWidth="1.5" className="stroke-wished" />
      )}
      {visited && <circle cx="8" cy="8" r={wished ? 3.5 : 4.5} className="fill-visited" />}
      {!visited && !wished && <circle cx="8" cy="8" r="1.5" className="fill-faint" />}
    </svg>
  );
}
