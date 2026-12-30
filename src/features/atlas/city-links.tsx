import type { City } from "@/domain/city";
import type { Dossier } from "@/domain/dossier";
import { cityMapLink, michelinLink } from "@/domain/links";
import { GuideLink } from "./outside-link";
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
