import { describe, expect, it } from "vitest";
import { CURATED_CITIES } from "@/data/cities";
import file from "@/data/places.json";
import type { CityId } from "@/domain/ids";
import { type Mesh, PARTS } from "@/features/globe/kit";
import { isAtWater, LANDMARKS, modelFor } from "@/features/globe/landmarks";
import { isWhole } from "@/features/globe/landmarks/parts";
import { REGIONS, type Region, regionOf, town, VARIANTS } from "@/features/globe/landmarks/towns";
import { DEPTHS, DOWN, HEIGHTS, UP } from "@/features/globe/stands";
import { OF_TRIPS } from "./views";

const PLACES = file.places.map(([number, name, code, lat, lng]) => ({
  ...{ id: `Q${number}` as CityId, name: String(name), countryCode: String(code) || null },
  ...{ lat: Number(lat), lng: Number(lng) },
}));
const placeOf = (name: string) => {
  const place = PLACES.find((one) => one.name === name);
  if (!place) throw new Error(`${name} is not in the list.`);
  return place;
};

/** What nobody would like to see on the globe. Building all shapes takes a while, so each one is only looked at once. */
function flawsOf(mesh: Mesh): string[] {
  let [top, bottom, reach, colours, isLikeALine] = [0, 0, 0, true, false];
  for (let i = 0; i < mesh.length; i += PARTS) {
    const [x, y, z, paint] = [mesh[i], mesh[i + 1], mesh[i + 2], mesh[i + 6]] as [number, number, number, number];
    // It is seen a little from above.
    const high = HEIGHTS * y - DEPTHS * z;
    [top, bottom, reach] = [Math.max(top, high), Math.min(bottom, high), Math.max(reach, Math.hypot(x, z))];
    colours &&= Number.isInteger(paint) && Math.abs(paint) <= 0xffffff;
    isLikeALine ||= OF_TRIPS.includes(Math.abs(paint));
  }
  return [
    ...(isWhole(mesh) ? [] : ["torn"]),
    ...(top > UP + 0.005 ? [`${top.toFixed(2)} high`] : []),
    ...(top < 0.3 ? ["flat"] : []),
    ...(bottom < -DOWN ? [`${bottom.toFixed(2)} deep`] : []),
    ...(reach > 0.65 ? [`${reach.toFixed(2)} wide`] : []),
    ...(colours ? [] : ["without a colour"]),
    ...(isLikeALine ? ["in the colour of a trip"] : []),
    ...(mesh.length / PARTS / 3 > 6000 ? ["too detailed"] : []),
  ];
}

describe("the landmark of a city", () => {
  it("is another one for each of our own cities", () => {
    const own = CURATED_CITIES.map(({ id }) => LANDMARKS[id]);
    expect(own.every(Boolean)).toBe(true);
    expect(new Set(own).size).toBe(CURATED_CITIES.length);
  });

  it("belongs to a place that the search can find", () => {
    const known = new Set<string>(PLACES.map(({ id }) => id));
    expect(Object.keys(LANDMARKS).filter((id) => !known.has(id))).toEqual([]);
    for (const [name, make] of [
      ["Paris", "paris"],
      ["Rome", "rome"],
      ["Vancouver", "vancouver"],
      ["Key West", "keyWest"],
      ["Kyoto", "kyoto"],
      ["Rio de Janeiro", "rio"],
    ] as const)
      expect(LANDMARKS[placeOf(name).id]?.name, name).toBe(make);
  });

  it("is whole, stands on its own ground and is neither too high nor too wide", { timeout: 20_000 }, () => {
    for (const [id, make] of Object.entries(LANDMARKS)) expect(flawsOf(make()), id).toEqual([]);
  });
});

describe("the town of all other cities", () => {
  it("is whole as well, in every region, with a harbour and without", { timeout: 20_000 }, () => {
    for (const region of REGIONS)
      for (let seed = 0; seed < VARIANTS; seed++)
        for (const hasHarbour of [false, true])
          expect(flawsOf(town(region, seed, hasHarbour)), `${region} ${seed} ${hasHarbour}`).toEqual([]);
  });

  it("looks as towns do in that part of the world", () => {
    const expected: Record<string, Region> = {
      ...{ Lyon: "central", Oxford: "british", Naples: "mediterranean", Bergen: "nordic", Sofia: "eastern" },
      ...{ Tunis: "maghreb", Timbuktu: "sahel", Lagos: "african", Riyadh: "arabian", Ankara: "turkish" },
      ...{ Isfahan: "persian", Ulaanbaatar: "steppe", Varanasi: "north_indian", Kochi: "south_indian" },
      ...{ Lahore: "mughal", Lhasa: "himalayan", "Xi'an": "chinese", Osaka: "japanese", Yangon: "golden" },
      ...{ Surabaya: "javanese", Melbourne: "australian", Boston: "american", "Santa Fe": "desert" },
      ...{ Guadalajara: "latin", Cusco: "andean", Nassau: "island", Nuuk: "arctic" },
    };
    for (const [name, region] of Object.entries(expected)) expect(regionOf(placeOf(name)), name).toBe(region);
    expect(new Set(PLACES.map(regionOf)).size).toBe(REGIONS.length);
  });

  it("is found for a place without a country, by what is close to it", () => {
    expect(regionOf({ lat: 48.5, lng: -2.5, countryCode: null })).toBe("central");
    expect(regionOf({ lat: 34.4, lng: 132.4, countryCode: null })).toBe("japanese");
    // Across the date line, from Fiji to Samoa
    expect(regionOf({ lat: -14, lng: -172, countryCode: null })).toBe("island");
    // Some places in the list have none either.
    expect(regionOf(placeOf("Yalta"))).toBe("eastern");
    expect(regionOf(placeOf("Kyrenia"))).toBe("mediterranean");
    expect(regionOf(placeOf("Hargeisa"))).toBe("arabian");
  });

  it("has boats if the city lies at the water, and only then", () => {
    for (const name of ["Vancouver", "Sydney", "Chicago", "Geneva", "Budapest", "Iquitos", "Lagos", "Osaka"])
      expect(isAtWater(placeOf(name)), name).toBe(true);
    for (const name of ["Madrid", "Mexico City", "Las Vegas", "Johannesburg", "Riyadh", "Denver", "Tehran", "Milan"])
      expect(isAtWater(placeOf(name)), name).toBe(false);
  });

  it("does not change, and is shared by cities that look the same", () => {
    const lyon = modelFor(placeOf("Lyon"));
    expect(lyon.key).toBe(modelFor(placeOf("Lyon")).key);
    expect(lyon.make()).toEqual(modelFor(placeOf("Lyon")).make());
    const keys = new Set(PLACES.map((place) => modelFor(place).key));
    expect(keys.size).toBeLessThan(400);
    // Places that someone has added have one too. On a small island there are always boats.
    const own = { id: "user-1", lat: -8.5, lng: 179.2, countryCode: "TV" } as const;
    expect(modelFor(own).key).toMatch(/^island \d harbour$/);
  });
});
