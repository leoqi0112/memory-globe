import { useId } from "react";
import { DOSSIERS_CHECKED } from "@/data/dossiers";
import type { City } from "@/domain/city";
import { formatDate } from "@/domain/dates";
import type { Dossier } from "@/domain/dossier";
import { highlightMapLink } from "@/domain/links";
import { OutsideLink } from "./outside-link";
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
      <div className="mt-5 grid @xl:grid-cols-2 gap-x-8 lg:mt-6">
        <Section title="Places" items={places(dossier.places)} />
        <Section title="Stays" items={places(dossier.stays)} />
        <Section title="Restaurants" items={places(dossier.restaurants)} />
        <Section title="Books" items={culture((kind) => kind === "book")} />
        <Section title="Films and series" items={culture((kind) => kind !== "book")} />
      </div>
      {works === "failed" && (
        <p className="border-line border-t py-4 text-[0.8125rem] text-muted">
          The books, films and series could not be loaded.
        </p>
      )}
      <p className="border-line border-t pt-4 text-[0.8125rem] text-faint">
        Last checked in {formatDate(DOSSIERS_CHECKED)}
      </p>
    </>
  );
}

type Item = { name: string; note: string; link: string };

function Section({ title, items }: { title: string; items: Item[] }) {
  const id = useId();
  if (items.length === 0) return null;
  return (
    <section aria-labelledby={id} className="border-line border-t pt-4 pb-6">
      <h3 id={id} className="text-[0.8125rem] text-muted">
        {title}
      </h3>
      <ul className="mt-2.5 grid gap-3">
        {items.map(({ name, note, link }) => (
          <li key={name}>
            <OutsideLink
              href={link}
              className="font-serif text-[1.125rem] leading-snug underline decoration-1 decoration-line underline-offset-4 transition-colors hover:decoration-paper"
            >
              {name}
            </OutsideLink>
            <p className="mt-0.5 text-pretty text-[0.8125rem] text-muted leading-5">{note}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
