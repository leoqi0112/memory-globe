import { useMemo, useState } from "react";
import { loadPlaces } from "@/data/places";
import type { City } from "@/domain/city";
import { type Searchable, searchIn } from "@/domain/search";

/** How many places that are not in the atlas a search offers. */
const MOST = 8;
const NONE: Searchable[] = [];

export type Search = ReturnType<typeof useSearch>;

/** What someone is looking for, among the cities in their atlas and in the list of all places. */
export function useSearch(atlas: City[]) {
  const [isOpen, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [places, setPlaces] = useState<Searchable[] | "waiting" | "failed">("waiting");

  const find = useMemo(() => searchIn(atlas, Array.isArray(places) ? places : NONE), [atlas, places]);
  const found = useMemo(() => find(typed, MOST), [find, typed]);

  function load() {
    setPlaces((before) => (before === "failed" ? "waiting" : before));
    loadPlaces().then(setPlaces, (error: unknown) => {
      console.warn("The list of places could not be loaded.", error);
      setPlaces("failed");
    });
  }

  return {
    /** Whether the field is in use. On a phone, the search then takes up the screen. */
    isOpen,
    typed,
    found,
    /** How far the list of places that are not in the atlas has come. */
    list: Array.isArray(places) ? ("ready" as const) : places,
    load,
    open: () => setOpen(true),
    type(text: string) {
      setOpen(true);
      setTyped(text);
    },
    close() {
      setOpen(false);
      setTyped("");
    },
  };
}
