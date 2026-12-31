/** A piece of a trip's line as the globe draws it: whole for a trip that was made, dashed for one to come. */
export function RouteMark({ isPlanned, className = "w-7" }: { isPlanned: boolean; className?: string }) {
  const colour = isPlanned ? "stroke-planned" : "stroke-visited";
  return (
    <svg viewBox="0 0 28 18" className={`shrink-0 fill-none ${className}`} strokeLinecap="round" aria-hidden="true">
      <path
        d="M4 13Q14-1 24 13"
        strokeWidth="3.25"
        strokeDasharray={isPlanned ? "3.6 5.6" : undefined}
        className={colour}
      />
      <circle cx="4" cy="13.5" r="2.75" strokeWidth="2.5" className={`fill-paper ${colour}`} />
      <circle cx="24" cy="13.5" r="2.75" strokeWidth="2.5" className={`fill-paper ${colour}`} />
    </svg>
  );
}
