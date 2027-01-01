import { type ReactNode, useEffect, useState } from "react";
import { askForStory } from "@/ai/historian";
import type { CityEntry } from "@/domain/atlas";
import { fileNameFor, type Story, toMarkdown } from "@/domain/story";
import type { Trip } from "@/domain/trip";
import { Button } from "../atlas/button";
import { saveFile } from "../atlas/export-atlas";
import { Icon } from "../atlas/icon";
import { Card } from "./assistant-card";
import { Signature } from "./plan-card";

type Props = {
  trip: Trip;
  story: Story;
  entries: CityEntry[];
  /** What else can be done with it, once it belongs to the trip. */
  children?: ReactNode;
};

/** The story of a trip. What it was made from stands below, with the stops. */
export function StoryCard({ trip, story, entries, children }: Props) {
  const { title, opening, chapters, closing, highlights } = story;
  const [hasCopied, setHasCopied] = useState<boolean | null>(null);
  useEffect(() => {
    if (hasCopied === null) return;
    const timer = setTimeout(() => setHasCopied(null), 4000);
    return () => clearTimeout(timer);
  }, [hasCopied]);

  const markdown = () => toMarkdown(story, trip, stopsOf(trip, entries));
  async function copy() {
    try {
      await navigator.clipboard.writeText(markdown());
      setHasCopied(true);
    } catch {
      // Someone has forbidden it, or the browser offers it only over a safe connection.
      setHasCopied(false);
    }
  }

  return (
    <Card kind="story" title={title}>
      <div className="grid gap-4 leading-relaxed">
        <Paragraphs text={opening} />
        {chapters.map(({ city, text }, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a story never changes, it can only be replaced as a whole
          <section key={i}>
            <h4 className="display mb-1.5 flex items-center gap-1.5 text-[1.0625rem] leading-tight">
              <Icon name="pin" className="size-4.5 text-visited" />
              <span className="wrap-anywhere">{city}</span>
            </h4>
            <Paragraphs text={text} />
          </section>
        ))}
        {closing && <Paragraphs text={closing} />}
        {highlights.length > 0 && (
          <section className="rounded-xl bg-ink px-3.5 py-3">
            <h4 className="display mb-2 text-base leading-tight">Highlights</h4>
            <ul className="grid gap-2">
              {highlights.map(({ city, text }, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: as above
                <li key={i} className="flex gap-2 text-[0.9375rem] leading-snug">
                  <Icon name="star" className="mt-0.5 size-4 text-wished" />
                  <span className="wrap-anywhere">
                    <strong className="font-extrabold">{city}:</strong> {text}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <Signature by={story.by} madeAt={story.madeAt} verb="Written" />
      <div className="flex flex-wrap gap-2">
        <Button icon="save" onClick={() => saveFile(fileNameFor(title), markdown(), "text/markdown")}>
          Save as Markdown
        </Button>
        <Button icon={hasCopied ? "check" : "copy"} onClick={() => void copy()}>
          {hasCopied ? "Copied" : "Copy"}
        </Button>
        {children}
      </div>
      <p role="status" className={hasCopied === false ? "text-[0.8125rem] text-notice" : "sr-only"}>
        {hasCopied === true && "The story has been copied."}
        {hasCopied === false && "The browser did not allow it. You can save the story instead."}
      </p>
    </Card>
  );
}

/** When someone was at each stop and how they liked it, as the end of the file lists it. */
const stopsOf = (trip: Trip, entries: CityEntry[]) =>
  askForStory(trip, entries).stops.map(({ city, start, end, rating }) => ({
    ...{ city: city.name, stay: { start, end }, rating },
  }));

const Paragraphs = ({ text }: { text: string }) =>
  text
    .split(/\n\s*\n/)
    .filter((part) => part.trim())
    .map((part, i) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: as above
      <p key={i} className="wrap-anywhere mt-2 text-pretty first-of-type:mt-0">
        {part}
      </p>
    ));
