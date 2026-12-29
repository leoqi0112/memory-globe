import Link from "next/link";
import { Sky } from "@/features/globe/sky";

export default function NotFound() {
  return (
    <main className="atlas-layout relative isolate h-dvh overflow-clip">
      <Sky />
      <div className="m-5 place-self-center rounded-3xl border-2 border-ink bg-paper px-6 py-5 [grid-area:1/1/-1/-1]">
        <h1 className="text-balance font-extrabold text-2xl leading-tight">There is nothing at this address.</h1>
        <p className="mt-3">
          <Link href="/" className="underline decoration-2 underline-offset-4">
            Open Memory Globe
          </Link>
        </p>
      </div>
    </main>
  );
}
