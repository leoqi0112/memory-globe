import type { City } from "@/domain/city";
import harbours from "../earth/harbours.json";
import type { Mesh } from "../kit";
import { cairo, capeTown, nairobi } from "./africa";
import { buenosAires, mexicoCity, newYork } from "./americas";
import { mumbai, seoul, tokyo } from "./asia";
import { budapest, prague, vienna, zermatt } from "./central-europe";
import { istanbul, london, paris } from "./europe";
import { beijing, hongKong, kyoto, shanghai, taipei } from "./far-east";
import { athens, barcelona, florence, lisbon, madrid, pisa, rome, santorini, venice } from "./mediterranean";
import { goreme, jerusalem, luxor } from "./near-east";
import { amsterdam, berlin, brussels, copenhagen, edinburgh, moscow, reykjavik, saintPetersburg } from "./north";
import { keyWest, miami, sanFrancisco, toronto, vancouver, washington } from "./north-america";
import { auckland, sydney, uluru } from "./oceania";
import { easterIsland, machuPicchu, rio } from "./south-america";
import { agra, angkor, bangkok, delhi, dubai, jaipur, kathmandu, kualaLumpur, petra, singapore } from "./south-asia";
import { regionOf, town, VARIANTS } from "./towns";
import { chicago, havana, honolulu, lasVegas, losAngeles, seattle } from "./western-america";

/** What stands on the globe for the curated cities and for others that many people travel to, by their ids. */
export const LANDMARKS: Record<string, () => Mesh> = {
  Q90: paris,
  Q84: london,
  Q406: istanbul,
  Q1490: tokyo,
  Q8684: seoul,
  Q1156: mumbai,
  Q60: newYork,
  Q1489: mexicoCity,
  Q1486: buenosAires,
  Q85: cairo,
  Q81788: cairo,
  Q5465: capeTown,
  Q3130: sydney,

  Q220: rome,
  Q237: rome,
  Q1524: athens,
  Q1492: barcelona,
  Q641: venice,
  Q13375: pisa,
  Q129296: santorini,
  Q597: lisbon,
  Q2807: madrid,
  Q2044: florence,
  Q6710593: goreme,
  Q1218: jerusalem,
  Q130514: luxor,
  Q64: berlin,
  Q727: amsterdam,
  Q649: moscow,
  Q656: saintPetersburg,
  Q1748: copenhagen,
  Q23436: edinburgh,
  Q239: brussels,
  Q1764: reykjavik,
  Q1085: prague,
  Q1741: vienna,
  Q1781: budapest,
  Q27494: zermatt,
  Q24639: vancouver,
  Q8652: miami,
  Q201516: miami,
  Q485186: keyWest,
  Q62: sanFrancisco,
  Q172: toronto,
  Q61: washington,
  Q65: losAngeles,
  Q23768: lasVegas,
  Q1297: chicago,
  Q5083: seattle,
  Q18094: honolulu,
  Q1563: havana,
  Q8678: rio,
  Q676203: machuPicchu,
  Q14452: easterIsland,
  Q233369: easterIsland,
  Q956: beijing,
  Q8686: shanghai,
  Q8646: hongKong,
  Q34600: kyoto,
  Q334: singapore,
  Q1861: bangkok,
  Q1865: kualaLumpur,
  Q11711: angkor,
  Q42941: agra,
  Q3037: kathmandu,
  Q612: dubai,
  Q5788: petra,
  Q987: delhi,
  Q1353: delhi,
  Q66485: jaipur,
  Q1867: taipei,
  Q3870: nairobi,
  Q33910: uluru,
  Q18042: uluru,
  Q37100: auckland,
};

const HARBOURS = new Set<string>();
let last = 0;
for (const step of harbours) {
  last += step;
  HARBOURS.add(`Q${last}`);
}

/** Whether the city lies at the sea, at a lake or at a river. */
export const isAtWater = ({ id }: Pick<City, "id">) => HARBOURS.has(id);

/** The same number for the same city, wherever and whenever. */
const numberOf = (id: string) => [...id].reduce((sum, letter) => (31 * sum + letter.charCodeAt(0)) % 65_521, 7);

/** The model for a city: its landmark, or a town as they are in its region. All that have the same key look the same. */
export function modelFor(city: Pick<City, "id" | "lat" | "lng" | "countryCode">): { key: string; make: () => Mesh } {
  const landmark = LANDMARKS[city.id];
  if (landmark) return { key: city.id, make: landmark };
  const [region, seed] = [regionOf(city), numberOf(city.id) % VARIANTS];
  // Nobody has told us whether a place that a person has added is at the water, but every small island is.
  const hasHarbour = isAtWater(city) || (region === "island" && city.id.startsWith("user-"));
  return { key: `${region} ${seed}${hasHarbour ? " harbour" : ""}`, make: () => town(region, seed, hasHarbour) };
}
