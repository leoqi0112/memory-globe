import { CURATED_WORKS } from "@/data/works";
import type { CultureSource } from "./culture-source";

/** The app's own choice. It has nothing about the cities that people add. */
export const curatedSource: CultureSource = {
  worksOf: async (city) => CURATED_WORKS.get(city.id) ?? [],
};
