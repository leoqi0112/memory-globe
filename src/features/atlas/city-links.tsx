import { type MouseEvent, type ReactNode, useState } from "react";
import type { City } from "@/domain/city";
import type { Dossier } from "@/domain/dossier";
import { cityMapLink, michelinLink } from "@/domain/links";
import { OutsideLink } from "./outside-link";

const PILL =
  "flex min-h-9 items-center gap-1.5 rounded-full border-2 px-3.5 py-1 font-bold text-[0.8125rem] transition-colors";

type Props = {
  city: City;
  michelin: Dossier["michelin"] | undefined;
  /** Adds the city to the atlas or takes it out again. Null when neither is possible. */
  change: { isIn: boolean; make: () => Promise<void> } | null;
};

export function CityLinks({ city, michelin, change }: Props) {
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {change && <ChangeButton key={city.id} {...change} />}
      <PillLink href={cityMapLink(city)}>Google Maps</PillLink>
      {michelin && <PillLink href={michelinLink(michelin.path)}>Michelin {michelin.lists}</PillLink>}
    </div>
  );
}

function PillLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <OutsideLink href={href} className={`${PILL} border-line hover:border-ink`}>
      {children}
      <svg
        viewBox="0 0 12 12"
        className="size-2.5 fill-none stroke-current"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M2 10 10 2M4 2h6v6" />
      </svg>
    </OutsideLink>
  );
}

/** One and the same button for both, so that it keeps the focus after it has done its work. */
function ChangeButton({ isIn, make }: NonNullable<Props["change"]>) {
  const [state, setState] = useState<"ready" | "busy" | "failed">("ready");

  async function onClick({ detail }: MouseEvent) {
    // The second click of a double click would undo the first.
    if (state === "busy" || detail > 1) return;
    setState("busy");
    try {
      await make();
      setState("ready");
    } catch (error) {
      console.warn("The atlas could not be changed.", error);
      setState("failed");
    }
  }

  return (
    <>
      {state === "failed" && (
        <p role="alert" className="w-full rounded-xl border-2 border-notice px-3 py-2 text-[0.8125rem] leading-5">
          This change could not be saved. Reload the page and try again.
        </p>
      )}
      <button
        type="button"
        aria-disabled={state === "busy"}
        onClick={onClick}
        className={`${PILL} cursor-pointer border-ink focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-offset-2 ${isIn ? "hover:bg-raised" : "bg-picked hover:bg-wished"}`}
      >
        {isIn ? "Remove from atlas" : "Add to atlas"}
      </button>
    </>
  );
}
