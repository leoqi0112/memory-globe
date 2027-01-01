import type { CultureSource } from "./culture-source";
import { curatedSource } from "./curated-source";

/** The one place that decides where books, films and series come from. */
export const source: CultureSource = curatedSource;
