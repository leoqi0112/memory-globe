// Makes src/data/places.json, the places that people can add to their atlas. Two lists decide which these are: the towns
// that Natural Earth knows, and whatever at least four languages of Wikivoyage, the free travel guide, describe as a town
// or an island. Wikidata knows what they are called today, where they lie and how well known they are. All of this is
// free to use. Download ne_10m_populated_places.geojson from https://github.com/nvkelso/natural-earth-vector, then run:
//   node scripts/pack-places.mjs <the downloaded file>
import { readFileSync, writeFileSync } from "node:fs";
import { setTimeout } from "node:timers/promises";
import { simplify } from "../src/domain/search.ts";

const [file] = process.argv.slice(2);
if (!file) throw new Error("Name the downloaded file.");

const NOT_TOWNS = new Set(["Scientific station", "Historic place", "Meteorological Station"]);

const GUIDES = "bn cs de el en eo es fa fi fr he hi it ja nl pl pt ro ru sv tr uk vi zh".split(" ");
const FEWEST_GUIDES = 4;

/** Kinds of places, as Wikidata calls them. */
const TOWN = new RegExp(
  String.raw`\b(city|town|village|municipality|commune|comune|frazione|settlement|locality|urban area|polis|resort)\b`.concat(
    String.raw`|\bcapital\b|\bisland$`,
  ),
  "i",
);
/** They lie inside a city, or have cities inside them. */
const PART_OR_WHOLE = new RegExp(
  "neighbo|borough|arrondissement|quartiere|rione|chōchō|old town|^city (cent|district$)|central business|^ward |^area of"
    .concat(
      "|^district of (Bangkok|Barcelona)|^(island )?country$|sovereign state|metropolitan|megacity|region of|region$",
    )
    .concat("|overseas|^dependent|collectivity|autonomous|group$|geographic|museum|airport|camp$|national park|^lake$")
    .concat("|^former (settlement|municipality|island|province)|^street|theme park|demarcation|federative unit"),
  "i",
);
/** Islands with so many cities that they are more like a country. */
const TOO_LARGE =
  "Q3757 Q35581 Q3492 Q13989 Q13987 Q13991 Q3812 Q125384 Q7792 Q124873 Q118863 Q120755 Q170479 Q25535".split(" ");
/** Districts of cities that no rule tells from towns. */
const DISTRICTS = ["Q239143", "Q2013767", "Q2132910", "Q2993461", "Q211861"];
/** Places that many travellers know and that no rule finds, with the names they go by. */
const ALSO = readNames(`
  Q233337=Deià; Q34374=Crete; Q275639=Cinque Terre; Q193103=Herceg Novi; Q37149=Gstaad; Q589968=Wengen;
  Q189849=Plitvice Lakes; Q186822=Lofoten; Q321471=Abisko; Q119936=Windermere; Q1025076=Keswick; Q1351868=Ericeira;
  Q1046217=Carvoeiro; Q695488=Albarracín; Q496968=Mojácar; Q105893254=Pamukkale; Q1344290=Ölüdeniz; Q947051=Datça;
  Q234783=Shaki; Q40729=Wadi Rum; Q134140=Abu Simbel; Q309436=Aït Benhaddou; Q6004235=Imlil; Q1209035=Diani Beach;
  Q745944=Watamu; Q3376139=Nungwi; Q3427396=Paje; Q331099=Island of Mozambique; Q2006546=Vilankulo;
  Q922360=Plettenberg Bay; Q1025086=Franschhoek; Q502141=Rishikesh; Q186182=Dharamshala; Q83443=Manali;
  Q1025124=Munnar; Q1012951=Varkala; Q1025271=Gokarna; Q4784002=Arambol; Q26732=Hampi; Q1025470=Nagarkot;
  Q9213=Lumbini; Q1196145=Hunza Valley; Q14214903=Ella; Q1345652=Mirissa; Q651301=Unawatuna; Q500061=Pingyao;
  Q31358=Yangshuo; Q933866=Shangri-La; Q1002193=Shirakawa-gō; Q535065=Mount Kōya; Q1004231=Fujikawaguchiko;
  Q994499=Kuta; Q1026424=Seminyak; Q2543000=Canggu; Q1524354=Gili Islands; Q1970352=Nusa Lembongan;
  Q375819=Ao Nang; Q511957=Phi Phi Islands; Q2726603=Ko Lanta; Q1639699=Koh Rong; Q14227026=Nong Khiaw;
  Q1317125=Mũi Né; Q370746=Côn Đảo; Q7560607=Phong Nha; Q111414=Coron; Q2280814=Siargao; Q49154=Provincetown;
  Q49148=Martha's Vineyard; Q49149=Nantucket; Q1431148=Mackinac Island; Q482993=Park City; Q1641728=Telluride;
  Q60537=Napa; Q859413=Big Sur; Q1012971=Lahaina; Q1026771=Kihei; Q29445=Juneau; Q991515=Canmore;
  Q1857392=Tadoussac; Q277408=Tulum; Q1709140=Bacalar; Q3048851=Sayulita; Q1572113=Utila; Q3209157=La Fortuna;
  Q2302554=Tamarindo; Q1463601=Jacó; Q2776723=Quepos; Q2292100=Manuel Antonio; Q3109610=Puerto Viejo de Talamanca;
  Q111444555=Monteverde; Q974239=Negril; Q737624=Vieques; Q1576707=Salento; Q1409503=Villa de Leyva;
  Q1013526=Puerto Ayora; Q529807=Máncora; Q950398=Písac; Q1003423=Tiradentes; Q175057=Fernando de Noronha;
  Q985513=Itacaré; Q233369=Hanga Roa; Q13060=Futaleufú; Q408765=Airlie Beach; Q33910=Uluru; Q1322992=Noosa;
  Q187197=Milford Sound; Q183113=Bora Bora; Q27242=Al-Ula; Q932302=Dingle; Q207736=St Andrews; Q852778=Whitby;
  Q1330558=Nosy Be; Q1051967=Caye Caulker; Q685369=Vík í Mýrdal; Q593597=Reine`);

function readNames(text) {
  return Object.fromEntries(text.split(";").map((pair) => pair.trim().split("=")));
}

/** Labels that nobody would write on a map. */
const PLAIN_NAMES = { Q235753: "Nikkō", Q13491: "Palamós", Q129296: "Santorini" };

/** Names that people type: short ones, former ones, and local ones that neither source has in good order. */
const NICKNAMES = {
  Q60: ["NYC", "New York City"],
  Q65: ["LA"],
  Q62: ["SF"],
  Q61: ["DC"],
  Q23768: ["Vegas"],
  Q34404: ["NOLA"],
  Q1345: ["Philly"],
  Q8678: ["Rio"],
  Q1489: ["CDMX", "Ciudad de México"],
  Q1156: ["Bombay"],
  Q1352: ["Madras"],
  Q1355: ["Bangalore"],
  Q1348: ["Calcutta"],
  Q1538: ["Poona"],
  Q79980: ["Benares"],
  Q406: ["Constantinople"],
  Q956: ["Peking"],
  Q16572: ["Canton"],
  Q1854: ["Saigon", "HCMC"],
  Q1861: ["Krung Thep"],
  Q1865: ["KL"],
  Q37995: ["Rangoon"],
  Q3630: ["Batavia"],
  Q16520: ["Pusan"],
  Q20927: ["Taegu"],
  Q20921: ["Taejon"],
  Q1899: ["Kiev"],
  Q48256: ["Dnipropetrovsk"],
  Q656: ["Leningrad", "Sankt-Peterburg"],
  Q914: ["Stalingrad"],
  Q887: ["Sverdlovsk"],
  Q891: ["Gorky"],
  Q1792: ["Danzig"],
  Q1799: ["Breslau"],
  Q31487: ["Cracow"],
  Q1829: ["Königsberg"],
  Q994: ["Tiflis"],
  Q1524: ["Athina"],
  Q17151: ["Salonica"],
  Q35997: ["Smyrna"],
  Q23430: ["Ulan Bator"],
  Q85: ["Al-Qahirah"],
  Q3766: ["Dimashq"],
  Q41183: ["Halab"],
  Q36433: ["Oporto"],
  Q36036: ["Lvov", "Lwów"],
  Q80985: ["Fès"],
  Q16666: ["Nanking"],
  Q11725: ["Chungking"],
  Q170322: ["Tsingtao"],
  Q61092: ["Penang"],
  Q11506: ["Bali"],
  Q214681: ["Goa"],
  Q6710593: ["Cappadocia"],
  Q208319: ["Hydra"],
  Q178488: ["Kefalonia"],
  Q173096: ["Evia"],
  Q209576: ["Ikaria"],
  Q8828: ["Majorca"],
  Q52636: ["Minorca"],
  Q875301: ["Miyajima"],
  Q234783: ["Sheki"],
  Q1025823: ["Kazbegi"],
  Q933866: ["Zhongdian"],
  Q535065: ["Koyasan"],
  Q33910: ["Ayers Rock"],
};

/** The languages of the names on the spot, as far as they use Latin letters, and the countries that speak them. */
const LANGUAGES = {
  ca: "ES AD",
  cs: "CZ",
  da: "DK",
  de: "DE AT CH LI IT LU BE",
  es: "ES MX GT SV HN NI CR PA CU DO CO VE EC PE BO CL AR UY PY PR",
  et: "EE",
  eu: "ES",
  fi: "FI",
  fr: "FR BE CH LU MC CA",
  hr: "HR BA",
  hu: "HU",
  id: "ID",
  is: "IS",
  it: "IT CH SM VA",
  lt: "LT",
  lv: "LV",
  nb: "NO",
  nl: "NL BE",
  pl: "PL",
  pt: "PT BR",
  ro: "RO MD",
  sk: "SK",
  sl: "SI",
  sq: "AL XK",
  sv: "SE FI",
  tr: "TR",
  vi: "VN",
};

/** They have their own code, while Wikidata counts them to the country they belong to. */
const TERRITORIES =
  "AS AW AX BL BM BQ CK CW FK FO GF GG GI GL GP GS GU HK IM JE KY MF MO MP MQ MS NC NF NU PF PM PN PR RE SH"
    .concat(" SJ SX TC TK VG VI WF YT")
    .split(" ");

/** The same for places that Natural Earth does not have. */
const TERRITORY_OF = {
  Q42000: "PF",
  Q183113: "PF",
  Q673400: "PF",
  Q256293: "NC",
  Q292500: "NC",
  Q655146: "MQ",
  Q16635: "GU",
  Q51679: "MP",
  Q31063: "CX",
  Q43296: "UM",
  Q23408: "BV",
  Q690333: "SJ",
  Q3405693: "GG",
  Q827604: "VG",
  Q1330151: "VG",
  Q1616654: "TC",
  Q1137202: "GS",
  Q502379: "HK",
};

/** Where Unicode's name for a country is not the one in everyday use. */
const COUNTRY_NAMES = {
  CD: "DR Congo",
  CG: "Congo",
  HK: "Hong Kong",
  MM: "Myanmar",
  MO: "Macau",
  PS: "Palestine",
};
const officialNames = new Intl.DisplayNames("en", { type: "region" });
const nameOfCountry = (code) =>
  COUNTRY_NAMES[code] ??
  officialNames
    .of(code)
    .replace(/&/g, "and")
    .replace(/^St\. /, "Saint ")
    .replace(/’/g, "'");

const km = (a, b) => {
  const [latA, latB, lng] = [a.lat, b.lat, a.lng - b.lng].map((degrees) => (degrees * Math.PI) / 180);
  const cosine = Math.sin(latA) * Math.sin(latB) + Math.cos(latA) * Math.cos(latB) * Math.cos(lng);
  return 6371 * Math.acos(Math.min(1, cosine));
};

/** Natural Earth knows the regions of its own places. These are for the others that share their name with one. */
const REGIONS = { Q871285: "Wyoming" };

/** Two names that come out the same here are the same to the search. */
const squash = (text) => simplify(text ?? "").replaceAll(" ", "");

async function askWikidata(query, tries = 3) {
  const response = await fetch("https://query.wikidata.org/sparql", {
    method: "POST",
    body: new URLSearchParams({ query }),
    headers: { Accept: "application/sparql-results+json", "User-Agent": "pack-places/1.0" },
  });
  // Now and then it is too busy, or breaks off in the middle of an answer.
  const answer = response.ok ? await response.json().catch(() => null) : null;
  if (!answer) {
    if (tries === 1) throw new Error(`Wikidata answers ${response.status}, and not completely`);
    await setTimeout(1000 * (Number(response.headers.get("Retry-After")) || 2));
    return askWikidata(query, tries - 1);
  }
  const plain = ({ value }) => value.replace("http://www.wikidata.org/entity/", "");
  return answer.results.bindings.map((row) =>
    Object.fromEntries(Object.entries(row).map(([name, value]) => [name, plain(value)])),
  );
}

/** Wikidata lets nobody ask more than five questions at a time. */
async function askAll(questions) {
  const waiting = [...questions];
  const answers = [];
  const askInTurn = async () => {
    for (let question = waiting.pop(); question; question = waiting.pop())
      for (const answer of await askWikidata(question)) answers.push(answer);
  };
  await Promise.all([askInTurn(), askInTurn(), askInTurn(), askInTurn()]);
  return answers;
}

const inParts = (list, size) =>
  Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));

/** A name that is the same in most languages is stored only once, for the language "mul". */
const aboutPlaces = (ids) => `SELECT ?id (SAMPLE(?label) AS ?name) (SAMPLE(?at) AS ?point) (SAMPLE(?links) AS ?articles)
    (GROUP_CONCAT(DISTINCT ?iso; separator="|") AS ?countries) (GROUP_CONCAT(DISTINCT ?kind; separator="|") AS ?kinds) {
  VALUES ?id { ${ids.map((id) => `wd:${id}`).join(" ")} }
  OPTIONAL { ?id rdfs:label ?english FILTER(lang(?english) = "en") }
  OPTIONAL { ?id rdfs:label ?shared FILTER(lang(?shared) = "mul") }
  BIND(COALESCE(?english, ?shared) AS ?label) FILTER(BOUND(?label))
  ?id wdt:P625 ?at; wikibase:sitelinks ?links.
  OPTIONAL { ?id wdt:P17/wdt:P297 ?iso }
  OPTIONAL { ?id wdt:P31/rdfs:label ?kind FILTER(lang(?kind) = "en") }
} GROUP BY ?id`;

const aboutNames = (pairs) => `SELECT ?id ?name {
  VALUES (?id ?language) { ${pairs.map(([id, language]) => `(wd:${id} "${language}")`).join(" ")} }
  ?id rdfs:label ?name FILTER(lang(?name) = ?language)
}`;

const aboutGuide = (language) =>
  `SELECT ?id { ?article schema:isPartOf <https://${language}.wikivoyage.org/>; schema:about ?id }`;

/** Where Wikidata's name is that of a district, a title of honour or a mistake, Natural Earth's is the better one. */
const isOffice = (name) =>
  /\b(District|County|Subdistrict|Governorate|Municipality|Banner|Ayuntamiento|Prefecture|Region|Metropolitan)\b/i.test(
    name,
  );
const BETTER_BEFORE = new Set(["Q913399", "Q280243", "Q5069408", "Q166838", "Q6947282"]);
function nameOf({ id, name }, before) {
  const words = name.split(/\s+/).length;
  const isLonger = words >= before.split(/\s+/).length + 2 && ` ${name} `.includes(` ${before} `);
  const isTitle = words > 4 || /^(Heroica|Greater|encampment) /.test(name);
  return isOffice(name) || isLonger || isTitle || BETTER_BEFORE.has(id) ? before : name;
}

/** "St. Louis" for "Saint Louis" and the other way round. */
const saintOf = (name) =>
  /\bSt\b\.?/.test(name) ? name.replace(/\bSt\b\.?/, "Saint") : name.replace(/\bSaint\b/, "St.");

/** Where the country is disputed, none is given, and the name of the territory takes its place. */
function countryOf({ id, lat, lng, countries }, listed) {
  if (id === JERUSALEM) return { country: null, territory: null };
  const isRussian = listed ? listed.ADM0NAME === "Russia" : countries.includes("RU");
  const isCrimea = isRussian && lat > 44.3 && lat < 46.1 && lng > 32.4 && lng < 36.7;
  if (isCrimea) return { country: null, territory: "Crimea" };
  if (countries.includes("EH")) return { country: null, territory: "Western Sahara" };
  if (id === NORTH_NICOSIA) return { country: null, territory: "Northern Cyprus" };
  if (["Somaliland", "Northern Cyprus"].includes(listed?.ADM0NAME))
    return { country: null, territory: listed.ADM0NAME };
  if (countries.includes("XK")) return { country: "XK", territory: null };
  if (TERRITORY_OF[id]) return { country: TERRITORY_OF[id], territory: null };
  if (!listed) return { country: countries.length === 1 ? countries[0] : undefined, territory: null };
  // Along borders, Natural Earth is sometimes on the wrong side.
  const isRight = countries.length === 0 || countries.includes(listed.ISO_A2) || TERRITORIES.includes(listed.ISO_A2);
  return { country: isRight ? listed.ISO_A2 : countries[0], territory: null };
}
const JERUSALEM = "Q1218";
const NORTH_NICOSIA = "Q2762100";

/** The Dutch towns are in the kingdom, says Wikidata, and that has no code of its own. */
const isDutch = ({ lat, lng }) => lat > 50.7 && lat < 53.6 && lng > 3.3 && lng < 7.3;

const listed = new Map();
for (const { properties, geometry } of JSON.parse(readFileSync(file, "utf8")).features) {
  const [lng, lat] = geometry.coordinates;
  const { WIKIDATAID: id, FEATURECLA: kind, POP_MAX: people } = properties;
  if (!/^Q\d+$/.test(id ?? "") || NOT_TOWNS.has(kind) || (listed.get(id)?.POP_MAX ?? -1) >= people) continue;
  listed.set(id, { ...properties, NAME: properties.NAME.replace(/\s+/g, " ").trim(), lng, lat });
}

const guides = new Map();
for (const { id } of await askAll(GUIDES.map(aboutGuide))) guides.set(id, (guides.get(id) ?? 0) + 1);
const described = [...guides].filter(([id, count]) => /^Q\d+$/.test(id) && count >= FEWEST_GUIDES).map(([id]) => id);

const known = await askAll(
  inParts([...new Set([...listed.keys(), ...described, ...Object.keys(ALSO)])], 400).map(aboutPlaces),
);
const found = known.flatMap(({ id, name, point, articles, countries, kinds }) => {
  const [lng, lat] = point.match(/-?[\d.]+(?:E-?\d+)?/g).map(Number);
  // Some still name the Soviet Union or East Germany beside the country of today.
  const codes = countries.split("|").filter((code) => code && code !== "SU" && code !== "DD");
  const place = { id, name, lng, lat, countries: codes, before: listed.get(id) };
  if (codes.length === 0 && isDutch(place)) codes.push("NL");
  const isTown = kinds.split("|").some((kind) => TOWN.test(kind));
  const isOther = kinds.split("|").some((kind) => PART_OR_WHOLE.test(kind)) || isOffice(name);
  if ([...TOO_LARGE, ...DISTRICTS].includes(id)) return [];
  // If it is listed much further away, it has the number of some other place.
  const isListed = place.before && km(place, place.before) < 60;
  if (!isListed && !ALSO[id] && !((guides.get(id) ?? 0) >= FEWEST_GUIDES && isTown && !isOther)) return [];
  if (!isListed) place.before = undefined;
  // Travellers look for what their guides describe, and that is not always what most encyclopedias have an article about.
  const fame = Number(articles) * (1 + (guides.get(id) ?? 0));
  const { country, territory } = countryOf(place, place.before);
  return country === undefined ? [] : [{ ...place, country, territory, fame }];
});

const inLocalLanguages = found.flatMap(({ id, country }) => {
  const spoken = Object.keys(LANGUAGES).filter((language) => LANGUAGES[language].split(" ").includes(country));
  return ["mul", ...spoken].map((language) => [id, language]);
});
const localNames = Map.groupBy(await askAll(inParts(inLocalLanguages, 1500).map(aboutNames)), ({ id }) => id);

/** The other names a place can be found by. The search takes the beginning of a name, so those add nothing. */
function otherNames(name, others) {
  const kept = [];
  for (const other of others.filter(Boolean)) {
    if ([name, ...kept].some((one) => squash(one).startsWith(squash(other)))) continue;
    const isLonger = (one) => squash(other).startsWith(squash(one));
    kept.splice(0, kept.length, ...kept.filter((one) => !isLonger(one)), other.trim());
  }
  return kept;
}

const places = found
  .map((place) => {
    const { before } = place;
    const given = ALSO[place.id] ?? PLAIN_NAMES[place.id];
    const plain = given ?? place.name.split("/")[0].trim();
    const name = before ? nameOf({ ...place, name: plain }, before.NAME) : plain;
    const local = localNames.get(place.id)?.map((row) => row.name) ?? [];
    // Natural Earth's column NAMEALT is left out. It has names of whole conurbations, damaged letters and other towns.
    const listedNames = before ? [before.NAME, before.NAME_EN, before.NAMEPAR] : [];
    const koh = place.country === "TH" ? name.replace(/^Ko /, "Koh ") : null;
    // The local names of towns in Asia and Africa are often in the letters used there.
    const readable = local.filter((text) => /^[\p{Script=Latin}\P{L}]+$/u.test(text));
    const others = [
      ...(NICKNAMES[place.id] ?? []),
      given ? null : place.name,
      ...listedNames,
      ...readable,
      saintOf(name),
      koh,
    ];
    return { ...place, name, region: before?.ADM1NAME ?? REGIONS[place.id], aliases: otherNames(name, others) };
  })
  .sort((a, b) => b.fame - a.fame || a.name.localeCompare(b.name));

/** Natural Earth has a second Niamey, for example, where Maradi is. */
const nameHolders = new Map(places.map(({ id, name, country }) => [`${squash(name)}, ${country}`, id]));
for (const place of places)
  place.aliases = place.aliases.filter((alias) => {
    const holder = nameHolders.get(`${squash(alias)}, ${place.country}`);
    return holder === undefined || holder === place.id;
  });

/** Some places are in the guides under another number than in the list. */
const isTwice = (place) =>
  !place.before &&
  places.some(
    (other) => other.before && other.country === place.country && other.name === place.name && km(other, place) < 60,
  );

/** Tells places of the same name in the same country apart by their region. If that does not help, the best known stays. */
const sameName = Map.groupBy(
  places.filter((place) => !isTwice(place)),
  ({ name, country, territory }) => `${name}, ${country ?? territory}`,
);
const lost = [];
const distinct = [...sameName.values()].flatMap((group) => {
  if (group.length === 1) return group.map((place) => ({ ...place, region: place.territory }));
  const kept = group.filter((place, i) => i === group.findIndex(({ region }) => region === place.region));
  const told = kept.filter((place) => place.region || place === group[0]);
  lost.push(...group.filter((place) => !told.includes(place)));
  return told.length === 1 ? told.map((place) => ({ ...place, region: place.territory })) : told;
});
distinct.sort((a, b) => b.fame - a.fame || a.name.localeCompare(b.name));

const round = (degrees) => Math.round(degrees * 100) / 100;
const rows = distinct.map(({ id, name, country, lat, lng, region, aliases }) => {
  const row = [Number(id.slice(1)), name, country ?? "", round(lat), round(lng), region ?? "", aliases.join("|")];
  while (row.at(-1) === "") row.pop();
  return row;
});
const codes = [...new Set(distinct.flatMap(({ country }) => country ?? []))].sort();
const countries = Object.fromEntries(codes.map((code) => [code, nameOfCountry(code)]));

// One place on each line, so that a later update shows what has changed.
const lines = rows.map((row) => JSON.stringify(row)).join(",\n");
writeFileSync(
  new URL("../src/data/places.json", import.meta.url),
  `{"countries":${JSON.stringify(countries)},\n"places":[\n${lines}\n]}\n`,
);
console.log(`Packed ${rows.length} places in ${codes.length} countries and territories.`);

if (process.argv.includes("--doubts")) {
  const isAlike = (a, b) => {
    const pairs = (text) => new Set([...text].slice(1).map((letter, i) => text[i] + letter));
    const [one, other] = [pairs(squash(a)), pairs(squash(b))];
    return (2 * [...one].filter((pair) => other.has(pair)).length) / (one.size + other.size) > 0.3;
  };
  const show = ({ id, name, country, territory }) => `${id} ${name}, ${country ?? territory}`;
  const renamed = distinct.filter(({ name, before }) => before && !isAlike(name, before.NAME));
  console.log(`\nCalled something else today:\n${renamed.map((p) => `${p.before.NAME} → ${show(p)}`).join("; ")}`);
  const fromGuides = distinct.filter(({ before }) => !before);
  console.log(`\nOnly in the guides: ${fromGuides.length}\n${fromGuides.map(show).join("; ")}`);
  console.log(`\nLeft out, because another place there has the same name:\n${lost.map(show).join("; ")}`);
}
