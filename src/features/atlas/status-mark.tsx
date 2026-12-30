import { DASHED, RING } from "../globe/marks";

type Props = { visited: boolean; wished: boolean; planned: boolean };

/**
 * Told apart by shape as well as colour: a dot for visited, a ring for the wishlist, or both together. A city that is
 * neither gets a dashed ring if a planned trip stops there, and otherwise a speck.
 */
export function StatusMark({ visited, wished, planned }: Props) {
  const isBlank = !visited && !wished;
  return (
    <svg viewBox="-8 -8 16 16" className="size-4 shrink-0 self-center" aria-hidden="true">
      {(wished || (isBlank && planned)) && (
        <circle
          r={visited ? RING.around : RING.alone}
          strokeWidth={RING.width}
          strokeDasharray={wished ? undefined : DASHED.join(" ")}
          className="fill-none stroke-wished"
        />
      )}
      {visited && <circle r={wished ? 3.5 : 4.5} className="fill-visited" />}
      {isBlank && !planned && <circle r="1.5" className="fill-faint" />}
    </svg>
  );
}
