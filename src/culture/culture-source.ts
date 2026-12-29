import type { City } from "@/domain/city";

export type Work = {
  kind: "book" | "film" | "series";
  title: string;
  /** Who wrote the book, directed the film or created the series. */
  maker: string;
  /** When it first came out. */
  year: number;
  link: string;
};

/**
 * Where the books, films and series that belong to a city come from. The screens know nothing else about them, and they
 * already wait for the answer and cope without one, so a source that asks a public API can take the place of this list.
 */
export interface CultureSource {
  worksOf(city: City): Promise<Work[]>;
}
