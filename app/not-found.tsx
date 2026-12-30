import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex h-dvh flex-col justify-center px-5 lg:px-24">
      <h1 className="font-serif text-2xl">There is nothing at this address.</h1>
      <p className="mt-3 text-muted">
        <Link href="/" className="underline underline-offset-4">
          Open Memory Globe
        </Link>
      </p>
    </main>
  );
}
