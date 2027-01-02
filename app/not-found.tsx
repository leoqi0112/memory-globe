import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid h-dvh place-items-center p-6">
      <div className="grid justify-items-center gap-6 text-center">
        <h1 className="display text-balance text-2xl leading-tight">There is nothing at this address.</h1>
        <Link
          href="/"
          className="press flex min-h-11 items-center px-5 font-medium text-[0.9375rem] text-ink [--edge:var(--color-paper)] [--face:var(--color-paper)]"
        >
          Open Memory Globe
        </Link>
      </div>
    </main>
  );
}
