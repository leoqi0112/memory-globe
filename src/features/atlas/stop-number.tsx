/** Where a stop comes on its trip. The globe shows the same number before its name. */
export function StopNumber({ number }: { number: number }) {
  return (
    <span aria-hidden="true" className="w-5 shrink-0 text-[0.8125rem] text-faint tabular-nums">
      {number}
    </span>
  );
}
