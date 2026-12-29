import { type ComponentProps, useId } from "react";
import { DOSSIERS_CHECKED } from "@/data/dossiers";
import type { City } from "@/domain/city";
import { formatDate } from "@/domain/dates";
import type { Dossier } from "@/domain/dossier";
import { highlightMapLink } from "@/domain/links";
import { OutsideLink } from "./outside-link";
import { SectionIcon } from "./section-icon";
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
      <div className="mt-6 grid @xl:grid-cols-2 gap-x-8 gap-y-6">
        <Section icon="places" title="Places" items={places(dossier.places)} />
        <Section icon="stays" title="Stays" items={places(dossier.stays)} />
        <Section icon="restaurants" title="Restaurants" items={places(dossier.restaurants)} />
        <Section icon="books" title="Books" items={culture((kind) => kind === "book")} />
        <Section icon="screen" title="Films and series" items={culture((kind) => kind !== "book")} />
      </div>
      {works === "failed" && (
        <p className="mt-6 text-[0.8125rem] text-muted">The books, films and series could not be loaded.</p>
      )}
      <p className="mt-6 text-[0.8125rem] text-muted">Last checked in {formatDate(DOSSIERS_CHECKED)}</p>
    </>
  );
}

type Item = { name: string; note: string; link: string };

function Section({
  icon,
  title,
  items,
}: {
  icon: ComponentProps<typeof SectionIcon>["name"];
  title: string;
  items: Item[];
}) {
  const id = useId();
  if (items.length === 0) return null;
  return (
    <section aria-labelledby={id}>
      <h3 id={id} className="flex items-center gap-2 font-extrabold text-base">
        <SectionIcon name={icon} />
        {title}
      </h3>
      <ul className="mt-1.5 grid gap-2.5 pl-8">
        {items.map(({ name, note, link }) => (
          <li key={name} className="leading-snug">
            <OutsideLink
              href={link}
              className="rounded-sm font-bold text-[0.9375rem] underline decoration-2 decoration-bright-sky underline-offset-3 transition-colors hover:decoration-visited"
            >
              {name}
            </OutsideLink>
            <p className="text-pretty text-[0.8125rem] text-muted">{note}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
