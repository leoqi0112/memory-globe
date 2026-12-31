import { Icon } from "./icon";

/** On a white page, which someone may have chosen for their whole system, the dark grey would stand out the most. */
const MISSING = "text-line forced-colors:text-[CanvasText] forced-colors:opacity-25";

type Props = { count: number; of: number; className?: string };

/** So many golden stars, and grey ones for the rest. What they mean has to be said beside them. */
export function Stars({ count, of, className = "size-4" }: Props) {
  return (
    <span className="flex gap-0.5" aria-hidden="true">
      {Array.from({ length: of }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a star is nothing but its place
        <Icon key={i} name="star" className={`${className} ${i < count ? "text-wished" : MISSING}`} />
      ))}
    </span>
  );
}
