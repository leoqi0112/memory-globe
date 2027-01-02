type Props = {
  value: number;
  most: number;
  label: string;
  /** What the numbers mean, for people who cannot see the bar. */
  text: string;
};

/** A fine line that grows while an assistant works. */
export function Gauge({ value, most, label, text }: Props) {
  const share = Math.min(1, value / most);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={most}
      aria-valuenow={Math.min(value, most)}
      aria-valuetext={text}
      className="overflow-hidden rounded-full bg-line forced-color-adjust-none"
    >
      <div
        // Even a small beginning can be seen.
        style={{ width: value > 0 ? `max(${100 * share}%, 0.5rem)` : 0 }}
        className="h-1 rounded-full bg-route transition-[width] duration-700 ease-out"
      />
    </div>
  );
}
