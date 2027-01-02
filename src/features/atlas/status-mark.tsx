import { MARKS, tokenOf } from "../globe/marks";

type Props = { visited: boolean; wished: boolean; planned: boolean; className?: string };

/** White lines have the colour of the text around them, so that they can also be seen on something white. */
const colourOf = (name: string | undefined) =>
  name === undefined ? "none" : name === "paper" ? "currentColor" : `var(--color-${name})`;

/** The mark of a city, as on the globe: a full one for a city that was visited, an open one for a city to come. */
export function StatusMark({ className = "size-4", ...status }: Props) {
  return (
    <svg viewBox="-8 -8 16 16" className={`shrink-0 ${className}`} aria-hidden="true">
      {MARKS[tokenOf(status)].map(({ path, fill, stroke, width }) => (
        <path key={path} d={path} fill={colourOf(fill)} stroke={colourOf(stroke)} strokeWidth={width} />
      ))}
    </svg>
  );
}
