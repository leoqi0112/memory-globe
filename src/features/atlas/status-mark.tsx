import { TOKENS, tokenOf } from "../globe/marks";

type Props = { visited: boolean; wished: boolean; planned: boolean; className?: string };

/** The token of a city, as it lies on the globe. */
export function StatusMark({ className = "size-6", ...status }: Props) {
  return (
    <svg viewBox="-12 -12 24 24" className={`shrink-0 overflow-visible ${className}`} aria-hidden="true">
      {TOKENS[tokenOf(status)].map(({ path, fill, stroke, width }: (typeof TOKENS)["visited"][number], i) => (
        <path
          // biome-ignore lint/suspicious/noArrayIndexKey: these never change their order
          key={i}
          d={path}
          fill={fill ? `var(--color-${fill})` : "none"}
          stroke={stroke && `var(--color-${stroke})`}
          strokeWidth={width}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}
