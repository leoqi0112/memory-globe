/** A piece of a trip's line as the globe draws it: whole for a trip that was made, dashed for one to come. */
export function RouteMark({ isPlanned }: { isPlanned: boolean }) {
  const arc = "M2.5 9.5Q14 .5 25.5 9.5";
  return (
    <svg viewBox="0 0 28 12" className="h-3 w-7 shrink-0 fill-none" strokeLinecap="round" aria-hidden="true">
      <path d={arc} strokeWidth="5" strokeDasharray={isPlanned ? "3.6 7.6" : undefined} className="stroke-ink" />
      <path
        d={arc}
        strokeWidth="2.5"
        strokeDasharray={isPlanned ? "3.6 7.6" : undefined}
        className={isPlanned ? "stroke-wished" : "stroke-visited"}
      />
    </svg>
  );
}
