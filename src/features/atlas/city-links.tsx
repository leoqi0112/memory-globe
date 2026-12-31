import type { City } from "@/domain/city";
import type { Dossier } from "@/domain/dossier";
import { cityMapLink, michelinLink } from "@/domain/links";
import { Button } from "./button";
import { GuideLink } from "./outside-link";

type Props = {
  city: City;
  michelin: Dossier["michelin"] | undefined;
  /** Adds the city to the atlas or takes it out again. Null when neither is possible. */
  change: { isIn: boolean; make: () => void } | null;
};

export function CityLinks({ city, michelin, change }: Props) {
  return (
    <div className="flex flex-wrap gap-2 *:flex-auto">
      {change && (
        // One and the same button for both, so that it keeps the focus after it has done its work. The second click of a
        // double click would undo the first.
        <Button icon={change.isIn ? "bin" : "plus"} onClick={({ detail }) => detail < 2 && change.make()}>
          {change.isIn ? "Remove from atlas" : "Add to atlas"}
        </Button>
      )}
      <GuideLink icon="pin" href={cityMapLink(city)}>
        Google Maps
      </GuideLink>
      {michelin && (
        <GuideLink icon={michelin.lists === "hotels" ? "bed" : "meal"} href={michelinLink(michelin.path)}>
          Michelin {michelin.lists}
        </GuideLink>
      )}
    </div>
  );
}
