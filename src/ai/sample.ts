import { source } from "@/culture/source";
import type { Assistant } from "./assistant";
import { samplePlan } from "./sample-architect";
import { sampleStory } from "./sample-historian";

/** Does both without any AI, right here in the browser. */
export const sampleAssistant: Assistant = {
  async plan(request) {
    const works = new Map(
      await Promise.all(
        request.stops.map(async (city) => [city.id, await source.worksOf(city).catch(() => [])] as const),
      ),
    );
    return samplePlan(request, (city) => works.get(city.id) ?? []);
  },
  tell: async (request) => sampleStory(request),
};
