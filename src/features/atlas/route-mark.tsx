/** A piece of a trip's line as the globe draws it: whole for a trip that was made, dashed for one to come. */
export function RouteMark({ isPlanned }: { isPlanned: boolean }) {
  return (
    <svg viewBox="0 0 24 10" className="h-2.5 w-6 shrink-0 fill-none" strokeWidth="1.5" aria-hidden="true">
      <path
        d="M1 8.5Q12 .5 23 8.5"
        strokeDasharray={isPlanned ? "3.5 2.6" : undefined}
        className={isPlanned ? "stroke-wished" : "stroke-visited"}
      />
    </svg>
  );
}
