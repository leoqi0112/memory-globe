type Props = {
  value: number;
  most: number;
  label: string;
  /** What the numbers mean, for people who cannot see the bar. */
  text: string;
  /** Its height and its colour. */
  className: string;
};

/** How far it is to the next goal. */
export function Gauge({ value, most, label, text, className }: Props) {
  const share = Math.min(1, value / most);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={most}
      aria-valuenow={Math.min(value, most)}
      aria-valuetext={text}
      className="overflow-hidden rounded-full bg-ink p-0.5 forced-color-adjust-none"
    >
      <div
        // Even a small beginning can be seen.
        style={{ width: value > 0 ? `max(${100 * share}%, 0.5rem)` : 0 }}
        className={`rounded-full transition-[width] duration-700 ease-out motion-reduce:transition-none ${className}`}
      />
    </div>
  );
}
