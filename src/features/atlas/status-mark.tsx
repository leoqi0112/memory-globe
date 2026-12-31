import { REACH, type Shape, TOKENS, tokenOf } from "../globe/marks";

type Props = { visited: boolean; wished: boolean; planned: boolean; className?: string };

const nameOf = (paint: readonly string[]) => `paint-${paint.join("-")}`;

function colourOf(paint: Shape["fill"]) {
  if (paint === undefined) return "none";
  return typeof paint === "string" ? `var(--color-${paint})` : `url(#${nameOf(paint)})`;
}

/** The token of a city, as it lies on the globe. Its colours need `TokenPaints` somewhere on the page. */
export function StatusMark({ className = "size-6", ...status }: Props) {
  return (
    <svg viewBox="-12 -12 24 24" className={`shrink-0 overflow-visible ${className}`} aria-hidden="true">
      {TOKENS[tokenOf(status)].map(({ path, fill, stroke, width, alpha, down }: Shape, i) => (
        <path
          // biome-ignore lint/suspicious/noArrayIndexKey: these never change their order
          key={i}
          d={path}
          fill={colourOf(fill)}
          stroke={colourOf(stroke)}
          strokeWidth={width}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={alpha}
          transform={down ? `translate(0 ${down})` : undefined}
        />
      ))}
    </svg>
  );
}

const PAINTS = new Map(
  (Object.values(TOKENS) as Shape[][])
    .flat()
    .flatMap(({ fill, stroke }) => [fill, stroke])
    .filter((paint) => Array.isArray(paint))
    .map((paint: readonly string[]) => [nameOf(paint), paint]),
);

/** What all tokens on the page are painted with. It has no size, but it must not be hidden, or they lose their colours. */
export const TokenPaints = () => (
  <svg className="absolute size-0" aria-hidden="true">
    <defs>
      {[...PAINTS].map(([name, colours]) => (
        <linearGradient key={name} id={name} gradientUnits="userSpaceOnUse" x1="0" y1={-REACH} x2="0" y2={REACH}>
          {colours.map((colour, i) => (
            <stop key={colour} offset={i} stopColor={`var(--color-${colour})`} />
          ))}
        </linearGradient>
      ))}
    </defs>
  </svg>
);
