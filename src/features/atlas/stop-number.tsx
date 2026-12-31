/** Where a stop comes on its trip. The globe shows the same number before its name. */
export function StopNumber({ number, isPlanned }: { number: number; isPlanned: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`display grid size-7 shrink-0 place-items-center rounded-full text-ink text-sm tabular-nums ${isPlanned ? "bg-planned" : "bg-visited"}`}
    >
      {number}
    </span>
  );
}
