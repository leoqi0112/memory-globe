/** Where a stop comes on its trip. The globe shows the same number before its name. */
export function StopNumber({ number }: { number: number }) {
  return (
    <span
      aria-hidden="true"
      className="grid size-6 shrink-0 place-items-center rounded-full border border-faint/60 font-medium text-xs tabular-nums"
    >
      {number}
    </span>
  );
}
