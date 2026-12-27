import type { City } from "@/domain/city";

/** The curated cities. Ids are Wikidata's, and each position is in the middle of the city. */
export const CURATED_CITIES: City[] = [
  curated("Q1486", "Buenos Aires", "Argentina", "AR", -34.5997, -58.3819),
  curated("Q85", "Cairo", "Egypt", "EG", 30.0444, 31.2358),
  curated("Q5465", "Cape Town", "South Africa", "ZA", -33.9253, 18.4239),
  curated("Q406", "Istanbul", "Türkiye", "TR", 41.01, 28.9603),
  curated("Q84", "London", "United Kingdom", "GB", 51.5072, -0.1275),
  curated("Q1489", "Mexico City", "Mexico", "MX", 19.4326, -99.1332),
  curated("Q1156", "Mumbai", "India", "IN", 18.94, 72.8355),
  curated("Q60", "New York", "United States", "US", 40.7128, -74.0061),
  curated("Q90", "Paris", "France", "FR", 48.8567, 2.3522),
  curated("Q8684", "Seoul", "South Korea", "KR", 37.56, 126.99),
  curated("Q3130", "Sydney", "Australia", "AU", -33.8678, 151.21),
  curated("Q1490", "Tokyo", "Japan", "JP", 35.6894, 139.6917),
];

function curated(id: City["id"], name: string, country: string, countryCode: string, lat: number, lng: number): City {
  return { id, name, region: null, country, countryCode, lat, lng };
}
