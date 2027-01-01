import { z } from "zod";
import { CityId } from "./ids";

export const City = z.object({
  id: CityId,
  name: z.string().trim().min(1).max(120),
  /** Set only where it is needed to tell two places with the same name apart. */
  region: z.string().trim().min(1).max(120).nullable(),
  /** Null where the country is disputed or unknown. */
  country: z.string().trim().min(1).max(120).nullable(),
  countryCode: z
    .string()
    .regex(/^[A-Z]{2}$/)
    .nullable(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
export type City = z.infer<typeof City>;

/** A city beyond the curated ones, which a person has added from the list of places. */
export const AddedCity = City.extend({
  source: z.enum(["place-list", "placed-by-hand"]),
  addedAt: z.iso.datetime(),
});
export type AddedCity = z.infer<typeof AddedCity>;

/** The region and country, or null for a place with neither. */
export function formatPlace({ region, country }: Pick<City, "region" | "country">): string | null {
  return [region, country].filter(Boolean).join(", ") || null;
}

export function formatCoordinates({ lat, lng }: Pick<City, "lat" | "lng">): string {
  return `${formatAxis(lat, "N", "S")}, ${formatAxis(lng, "E", "W")}`;
}

function formatAxis(degrees: number, positive: string, negative: string): string {
  const size = Math.abs(degrees).toFixed(2);
  if (Number(size) === 0) return `${size}°`;
  return `${size}° ${degrees > 0 ? positive : negative}`;
}

const RAD = Math.PI / 180;
const EARTH = 6371;

/** The shortest way around the globe, in kilometres. */
export function distanceBetween(from: Pick<City, "lat" | "lng">, to: Pick<City, "lat" | "lng">): number {
  const [north, east] = [((to.lat - from.lat) * RAD) / 2, ((to.lng - from.lng) * RAD) / 2];
  const half = Math.sin(north) ** 2 + Math.cos(from.lat * RAD) * Math.cos(to.lat * RAD) * Math.sin(east) ** 2;
  return 2 * EARTH * Math.asin(Math.min(1, Math.sqrt(half)));
}
