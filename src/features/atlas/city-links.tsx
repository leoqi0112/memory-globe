import { type MouseEvent, type ReactNode, useState } from "react";
import type { City } from "@/domain/city";
import type { Dossier } from "@/domain/dossier";
import { cityMapLink, michelinLink } from "@/domain/links";
import { OutsideLink } from "./outside-link";

const SHAPE = "flex min-h-9 items-center gap-2 text-[0.8125rem] transition-colors";

type Props = {
  city: City;
  michelin: Dossier["michelin"] | undefined;
  /** Adds the city to the atlas or takes it out again. Null when neither is possible. */
  change: { isIn: boolean; make: () => Promise<void> } | null;
};

export function CityLinks({ city, michelin, change }: Props) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-6">
      {change && <ChangeButton key={city.id} {...change} />}
      <GuideLink href={cityMapLink(city)}>Google Maps</GuideLink>
      {michelin && <GuideLink href={michelinLink(michelin.path)}>Michelin {michelin.lists}</GuideLink>}
    </div>
  );
}

function GuideLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <OutsideLink href={href} className={`${SHAPE} text-muted hover:text-paper`}>
      {children}
      <svg viewBox="0 0 12 12" className="size-2.5 fill-none stroke-current" strokeWidth="1.25" aria-hidden="true">
        <path d="m1.5 10.5 9-9M3.5 1.5h7v7" />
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
        <p role="alert" className="my-1.5 w-full border-notice border-l-2 pl-3 text-[0.8125rem] leading-5">
          This change could not be saved. Reload the page and try again.
        </p>
      )}
      <button
        type="button"
        aria-disabled={state === "busy"}
        onClick={onClick}
        className={`${SHAPE} cursor-pointer border px-3.5 focus-visible:outline-2 focus-visible:outline-paper focus-visible:outline-offset-2 ${isIn ? "border-line text-muted hover:border-faint hover:text-paper" : "border-faint hover:border-paper hover:bg-raised"}`}
      >
        {isIn ? "Remove from atlas" : "Add to atlas"}
      </button>
    </>
  );
}
