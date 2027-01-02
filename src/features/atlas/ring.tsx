import type { ReactNode } from "react";

type Props = {
  value: number;
  most: number;
  label: string;
  /** What the numbers mean, for people who cannot see the ring. */
  text: string;
  /** Its size. */
  className: string;
  /** What it surrounds. */
  children: ReactNode;
};

/** A fine ring that closes on the way to the next goal. */
export function Ring({ value, most, label, text, className, children }: Props) {
  const share = Math.min(1, value / most);
  return (
    <span
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={most}
      aria-valuenow={Math.min(value, most)}
      aria-valuetext={text}
      className={`relative grid shrink-0 place-items-center ${className}`}
    >
      <svg
        viewBox="-20 -20 40 40"
        className="absolute inset-0 size-full -rotate-90 fill-none stroke-current"
        strokeWidth="2"
        aria-hidden="true"
      >
        <circle r="18.5" opacity="0.16" />
        {share > 0 && (
          <circle
            r="18.5"
            pathLength="100"
            strokeLinecap="round"
            strokeDasharray={`${100 * share} 100`}
            className="transition-[stroke-dasharray] duration-700 ease-out"
          />
        )}
      </svg>
      {children}
    </span>
  );
}
