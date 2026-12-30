import type { ReactNode } from "react";
import type { City } from "@/domain/city";
import type { Dossier } from "@/domain/dossier";
import { cityMapLink, michelinLink } from "@/domain/links";
import { OutsideLink } from "./outside-link";
import { TextButton } from "./text-button";

type Props = {
  city: City;
  michelin: Dossier["michelin"] | undefined;
  /** Adds the city to the atlas or takes it out again. Null when neither is possible. */
  change: { isIn: boolean; make: () => void } | null;
};

export function CityLinks({ city, michelin, change }: Props) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-6">
      {change && (
        // One and the same button for both, so that it keeps the focus after it has done its work. The second click of a
        // double click would undo the first.
        <TextButton onClick={({ detail }) => detail < 2 && change.make()}>
          {change.isIn ? "Remove from atlas" : "Add to atlas"}
        </TextButton>
      )}
      <GuideLink href={cityMapLink(city)}>Google Maps</GuideLink>
      {michelin && <GuideLink href={michelinLink(michelin.path)}>Michelin {michelin.lists}</GuideLink>}
    </div>
  );
}

function GuideLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <OutsideLink
      href={href}
      className="flex min-h-11 items-center gap-2 text-[0.8125rem] text-muted transition-colors hover:text-paper lg:min-h-9"
    >
      {children}
      <svg viewBox="0 0 12 12" className="size-2.5 fill-none stroke-current" strokeWidth="1.25" aria-hidden="true">
        <path d="m1.5 10.5 9-9M3.5 1.5h7v7" />
      </svg>
    </OutsideLink>
  );
}
