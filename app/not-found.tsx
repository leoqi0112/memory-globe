import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid h-dvh place-items-center p-4">
      <div className="window grid justify-items-center gap-5 px-8 py-7 text-center">
        <h1 className="display text-balance text-2xl leading-tight">There is nothing at this address.</h1>
        <Link
          href="/"
          className="key flex min-h-11 items-center px-5 font-extrabold text-ink [--edge:var(--color-go-edge)] [--face:var(--color-go)]"
        >
          Open Memory Globe
        </Link>
      </div>
    </main>
  );
}
