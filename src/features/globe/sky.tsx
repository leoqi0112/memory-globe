import type { Ref } from "react";
import clouds from "./clouds.json";

const { width, height } = clouds;
/** The clouds repeat this often, which is enough to fill the widest window while they pass by a whole round. */
const ROUNDS = 3;
/** The first round is drawn once. One copy lies to the left of the picture, because its last heap reaches into it. */
const COPIES = [-1, 1, 2];

/** The summer sky behind the globe, with two banks of clouds. */
export function Sky({ ref }: { ref?: Ref<HTMLDivElement> }) {
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none relative -z-30 -mb-8 overflow-clip bg-linear-to-b from-sky via-60% via-bright-sky to-haze [grid-area:1/1/3/-1] lg:mb-0 lg:[grid-area:1/1/-1/-1] sideways:mb-0 sideways:[grid-area:1/1/-1/-1]"
    >
      <Bank name="far" />
      <Bank name="near" />
    </div>
  );
}

function Bank({ name }: { name: "far" | "near" }) {
  return (
    <svg
      viewBox={`0 0 ${width * ROUNDS} ${height}`}
      className="absolute bottom-0 left-0 h-[max(62%,18vw)] w-auto max-w-none"
      aria-hidden="true"
    >
      <g id={`${name}-clouds`}>
        {clouds[name].map(({ body, shade }) => (
          <g key={body}>
            <path d={body} className={name === "far" ? "fill-far-cloud" : "fill-cloud"} />
            <path d={shade} className={name === "far" ? "fill-far-cloud-shade" : "fill-cloud-shade"} />
          </g>
        ))}
      </g>
      {COPIES.map((copy) => (
        <use key={copy} href={`#${name}-clouds`} x={copy * width} />
      ))}
    </svg>
  );
}

/**
 * Moves the clouds to where they are once the globe has turned by this share of the way round. The nearer bank passes
 * faster, as the layers of a painted background do when the camera moves.
 */
export function moveClouds(sky: HTMLElement, turned: number) {
  // One by one, because a variable on the sky would make the browser style every single cloud again in every frame.
  for (const [i, bank] of [...(sky.children as HTMLCollectionOf<SVGSVGElement>)].entries())
    bank.style.transform = `translate3d(${(-100 * ((turned * (i + 1)) % 1)) / ROUNDS}%, 0, 0)`;
}
