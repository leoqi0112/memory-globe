/** The number of a level on a purple stone with six corners. */
export function LevelBadge({ level, className }: { level: number | null; className: string }) {
  return (
    <span
      className={`relative grid shrink-0 place-items-center forced-color-adjust-none ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="-14 -14 28 29" className="absolute inset-0 size-full" strokeLinejoin="round" aria-hidden="true">
        <path d="M0-8.5 8-4V6.5L0 11-8 6.5V-4Z" strokeWidth="6" className="fill-level-edge stroke-level-edge" />
        <path d="M0-9.5 8-5V4L0 8.5-8 4V-5Z" strokeWidth="6" className="fill-level stroke-level" />
      </svg>
      <span className="display relative -top-[4%] text-ink leading-none">{level}</span>
    </span>
  );
}
