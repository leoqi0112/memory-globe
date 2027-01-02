import { useId } from "react";
import { DOSSIERS_CHECKED } from "@/data/dossiers";
import type { City } from "@/domain/city";
import { formatDate } from "@/domain/dates";
import type { Dossier } from "@/domain/dossier";
import { highlightMapLink } from "@/domain/links";
import { Icon, type IconName } from "./icon";
import { LINK, OutsideLink } from "./outside-link";
import { useWorks } from "./use-works";

/** What is worth seeing in a city, where to stay and eat, and the books, films and series that belong to it. */
export function DossierSections({ city, dossier }: { city: City; dossier: Dossier }) {
  const works = useWorks(city);
  const places = (highlights: Dossier["places"]) =>
    highlights.map((highlight) => ({ ...highlight, link: highlightMapLink(highlight, city) }));
  const culture = (isWanted: (kind: string) => boolean) =>
    (Array.isArray(works) ? works : [])
      .filter(({ kind }) => isWanted(kind))
      .map(({ title, maker, year, link }) => ({ name: title, note: `${maker}, ${year}`, link }));

  return (
    <>
      <div className="grid @xl:grid-cols-2 items-start gap-x-8 gap-y-5 border-line border-t pt-5">
        <Section title="Places" icon="map" items={places(dossier.places)} />
        <Section title="Stays" icon="bed" items={places(dossier.stays)} />
        <Section title="Restaurants" icon="meal" items={places(dossier.restaurants)} />
        <Section title="Books" icon="book" items={culture((kind) => kind === "book")} />
        <Section title="Films and series" icon="film" items={culture((kind) => kind !== "book")} />
      </div>
      {works === "failed" && (
        <p className="text-[0.8125rem] text-muted">The books, films and series could not be loaded.</p>
      )}
      <p className="text-[0.8125rem] text-faint">Last checked in {formatDate(DOSSIERS_CHECKED)}</p>
    </>
  );
}

type Item = { name: string; note: string; link: string };
type SectionProps = { title: string; icon: IconName; items: Item[] };

function Section({ title, icon, items }: SectionProps) {
  const id = useId();
  if (items.length === 0) return null;
  return (
    <section aria-labelledby={id}>
      <h3 id={id} className="flex items-center gap-2 text-[0.8125rem] text-muted leading-tight">
        <Icon name={icon} className="size-4.5" />
        {title}
      </h3>
      <ul className="mt-2.5 grid gap-2.5">
        {items.map(({ name, note, link }) => (
          <li key={name}>
            <OutsideLink href={link} className={`${LINK} text-[0.9375rem] leading-snug`}>
              {name}
            </OutsideLink>
            <p className="mt-0.5 text-pretty text-[0.8125rem] text-muted leading-snug">{note}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
