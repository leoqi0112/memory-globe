import type { Atlas, Wish } from "@/domain/atlas";
import type { CityId, StopId } from "@/domain/ids";
import type { Trip } from "@/domain/trip";
import type { Visit } from "@/domain/visit";

/**
 * Invented travels that give a first-time visitor something to look at. Every record is marked as a sample, so all of
 * them can be cleared without touching anything a person wrote.
 */
const WRITTEN = "2026-12-27T00:00:00.000Z";

const londonToCairo: Trip = {
  id: "trip-sample-london-to-cairo",
  name: "London to Cairo",
  status: "completed",
  stops: [
    { id: "stop-sample-london", cityId: "Q84", days: [] },
    { id: "stop-sample-paris", cityId: "Q90", days: [] },
    { id: "stop-sample-istanbul", cityId: "Q406", days: [] },
    { id: "stop-sample-cairo", cityId: "Q85", days: [] },
  ],
  start: "2024-10-04",
  end: "2024-10-21",
  notes: "Train under the Channel, then two flights. Next time fewer museums and more time near the water.",
  plan: null,
  story: null,
  origin: "sample",
  createdAt: WRITTEN,
  updatedAt: WRITTEN,
};

const acrossThePacific: Trip = {
  id: "trip-sample-across-the-pacific",
  name: "Across the Pacific",
  status: "planned",
  stops: [
    { id: "stop-sample-seoul", cityId: "Q8684", days: [] },
    { id: "stop-sample-tokyo", cityId: "Q1490", days: [] },
    { id: "stop-sample-mexico-city", cityId: "Q1489", days: [] },
    { id: "stop-sample-buenos-aires", cityId: "Q1486", days: [] },
  ],
  start: "2027-04",
  end: "2027-05",
  notes: "Early enough for the end of the cherry blossom. Keep the last week loose.",
  plan: null,
  story: null,
  origin: "sample",
  createdAt: WRITTEN,
  updatedAt: WRITTEN,
};

const visits: Visit[] = [
  visit("new-york-2018", "Q60", {
    start: "2018-05",
    rating: 4,
    note: "First time. Walked from Harlem to the Battery in one day and could not feel my feet.",
  }),
  visit("cape-town-2022", "Q5465", {
    start: "2022-02-11",
    end: "2022-02-20",
    rating: 5,
    note: "The cloud came down over Table Mountain like a cloth, exactly as everyone had said it would.",
  }),
  visit("new-york-2023", "Q60", {
    start: "2023-12-29",
    end: "2024-01-03",
    rating: 5,
    note: "New Year with old friends in Brooklyn. Cold, clear and quiet by the river.",
  }),
  visit("london-2024", "Q84", {
    stopId: "stop-sample-london",
    start: "2024-10-04",
    end: "2024-10-07",
    rating: 4,
    note: "Two slow days in the British Museum. Walked the South Bank on the last evening.",
  }),
  visit("paris-2024", "Q90", {
    stopId: "stop-sample-paris",
    start: "2024-10-07",
    end: "2024-10-11",
    rating: 4,
    note: "Cycled along the Canal Saint-Martin. Stood in front of the Water Lilies until closing.",
  }),
  visit("istanbul-2024", "Q406", {
    stopId: "stop-sample-istanbul",
    start: "2024-10-11",
    end: "2024-10-16",
    rating: 5,
    note: "Took the ferry to Kadıköy for lunch and stayed until the lights came on across the water.",
  }),
  visit("cairo-2024", "Q85", {
    stopId: "stop-sample-cairo",
    start: "2024-10-16",
    end: "2024-10-21",
    rating: 4,
    note: "Giza at opening time, before the heat. Khan el-Khalili after dark was the best evening of the trip.",
  }),
  visit("sydney", "Q3130", {
    note: "A long layover, years ago. Saw the Opera House from the Manly ferry and nothing else.",
  }),
];

const wishes: Wish[] = [wish("Q1490"), wish("Q1489"), wish("Q1486"), wish("Q60")];

export const SAMPLE_ATLAS: Atlas = { cities: [], visits, trips: [londonToCairo, acrossThePacific], wishes };

function visit(
  key: string,
  cityId: CityId,
  details: Partial<Pick<Visit, "start" | "end" | "rating">> & { note: string; stopId?: StopId },
): Visit {
  return {
    id: `visit-sample-${key}`,
    cityId,
    stopId: null,
    start: null,
    end: null,
    rating: null,
    origin: "sample",
    createdAt: WRITTEN,
    updatedAt: WRITTEN,
    ...details,
  };
}

function wish(cityId: CityId): Wish {
  return { cityId, addedAt: WRITTEN, origin: "sample" };
}
