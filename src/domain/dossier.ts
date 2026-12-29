/** Something worth knowing about before going there. */
export type Highlight = {
  name: string;
  note: string;
  /** What to look for on a map, where the name and the city alone could lead somewhere else. */
  mapQuery?: string;
};

/** What the app itself has to say about a curated city. Its books, films and series come from a `CultureSource`. */
export type Dossier = {
  places: Highlight[];
  stays: Highlight[];
  restaurants: Highlight[];
  /** The Michelin Guide has pages with restaurants for some cities and only with hotels for others. */
  michelin: { lists: "restaurants" | "hotels"; path: string };
};
