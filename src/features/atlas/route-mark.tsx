/** A piece of a trip's route as the globe shows it: whole for a trip that was made, in dashes for one to come. */
export function RouteMark({ isPlanned, className = "w-6" }: { isPlanned: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 12" className={`shrink-0 ${className}`} strokeLinecap="round" aria-hidden="true">
      <path
        d="M4.5 8.5Q12 0 19.5 8.5"
        strokeWidth="1.5"
        strokeDasharray={isPlanned ? "2 3.1" : undefined}
        className="fill-none stroke-route"
      />
      <circle cx="3" cy="9.75" r="1.75" className="fill-route" />
      <circle cx="21" cy="9.75" r="1.75" className="fill-route" />
    </svg>
  );
}
