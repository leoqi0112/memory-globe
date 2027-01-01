import { z } from "zod";
import { formatDateRange, type Stay } from "./dates";
import { Author, Text } from "./plan";

const Name = z.string().trim().min(1).max(300);

/** The story of a trip. It keeps the names of the cities, so that it stays whole when the trip changes later. */
export const Story = z.object({
  title: Name,
  opening: Text.min(1),
  chapters: z.array(z.object({ city: Name, text: Text.min(1) })).max(100),
  closing: Text,
  highlights: z.array(z.object({ city: Name, text: Text.min(1) })).max(20),
  by: Author,
  madeAt: z.iso.datetime(),
});
export type Story = z.infer<typeof Story>;

/** A stop as the end of the file lists it. */
export type StopInStory = { city: string; stay: Stay; rating: number | null };

/** The story as the text of a Markdown file, with the dates and ratings that it was made from. */
export function toMarkdown(story: Story, trip: { name: string } & Stay, stops: StopInStory[]): string {
  const { title, opening, chapters, closing, highlights } = story;
  const when = ({ start, end }: Stay) => (start ? formatDateRange(start, end) : "");
  const facts = [trip.name === title ? "" : trip.name, when(trip)].filter(Boolean).join(", ");
  const list = stops.map(({ city, stay, rating }, i) => {
    const details = [when(stay), rating && `${rating} of 5 stars`].filter(Boolean).join(", ");
    return `${i + 1}. **${plain(city)}**${details && `: ${plain(details)}`}`;
  });
  return `${[
    `# ${plain(title)}`,
    facts && `*${plain(facts)}*`,
    paragraphs(opening),
    ...chapters.flatMap(({ city, text }) => [`## ${plain(city)}`, paragraphs(text)]),
    closing && `---\n\n${paragraphs(closing)}`,
    highlights.length > 0 && "## Highlights",
    highlights.map(({ city, text }) => `- **${plain(city)}:** ${plain(text)}`).join("\n"),
    "## The way",
    list.join("\n"),
    `*${CREDITS[story.by]}*`,
  ]
    .filter(Boolean)
    .join("\n\n")}\n`;
}

const CREDITS: Record<Story["by"], string> = {
  claude: "Written by Claude from the notes in Memory Globe.",
  sample: "A sample that Memory Globe has put together from the notes, without AI.",
};

/** Without this, a star or a number in someone's own words would turn into a list or make the rest slanted. */
function plain(text: string): string {
  return text
    .replace(/\s+/g, " ")
    .replace(/[\\`*_[\]<>|~]|&(?=#?\w+;)/g, "\\$&")
    .replace(/^(\d+)([.)] )/, "$1\\$2")
    .replace(/^([#+-])/, "\\$1")
    .trim();
}

const paragraphs = (text: string) =>
  text
    .split(/\n\s*\n/)
    .map(plain)
    .filter(Boolean)
    .join("\n\n");

/** A name for the file that every system accepts, such as "london-to-cairo.md". */
export function fileNameFor(title: string): string {
  const name = title
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${name || "trip"}.md`;
}
