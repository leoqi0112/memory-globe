/**
 * Which continent a country belongs to, as the United Nations divide the world for their statistics (M49). A country that
 * lies on two of them, such as Türkiye or Russia, has only one here.
 */
const COUNTRIES = {
  Africa: `DZ AO BJ BW BF BI CM CV CF TD KM CG CD CI DJ EG GQ ER SZ ET GA GM GH GN GW KE LS LR LY MG MW ML MR MU YT MA MZ
    NA NE NG RE RW SH ST SN SC SL SO ZA SS SD TZ TG TN UG EH ZM ZW IO TF`,
  Antarctica: "AQ",
  Asia: `AF AM AZ BH BD BT BN KH CN CY GE HK IN ID IR IQ IL JP JO KZ KW KG LA LB MO MY MV MN MM NP KP OM PK PS PH QA KR SA
    SG LK SY TW TJ TH TL TR TM AE UZ VN YE`,
  Europe: `AX AL AD AT BY BE BA BG HR CZ DK EE FO FI FR DE GI GR GG HU IS IE IM IT JE XK LV LI LT LU MT MD MC ME NL MK NO
    PL PT RO RU SM RS SK SI ES SJ SE CH UA GB VA`,
  "North America": `AG AI AW BS BB BZ BM BQ CA KY CR CU CW DM DO SV GL GD GP GT HT HN JM MQ MX MS NI PA PR BL KN LC MF PM VC
    SX TT TC US VG VI`,
  Oceania: "AS AU CX CC CK FJ PF GU HM KI MH FM NR NC NZ NU NF MP PW PG PN WS SB TK TO TV UM VU WF",
  "South America": "AR BO BR BV CL CO EC FK GF GY PY PE GS SR UY VE",
};
export type Continent = keyof typeof COUNTRIES;

const CONTINENTS = new Map(
  Object.entries(COUNTRIES).flatMap(([continent, codes]) =>
    codes.split(/\s+/).map((code) => [code, continent as Continent] as const),
  ),
);

/** Null for a place whose country is disputed or unknown. */
export const continentOf = (countryCode: string | null): Continent | null => CONTINENTS.get(countryCode ?? "") ?? null;
