import type { Work } from "@/culture/culture-source";
import type { CityId } from "@/domain/ids";
import { openLibraryLink, tmdbLink } from "@/domain/links";

/**
 * Books, films and series that are set in each city or were made by people from there. All links were checked in December
 * 2026: the numbers of the books in Open Library, those of the films and series in Wikidata.
 */
export const CURATED_WORKS = new Map<CityId, Work[]>([
  [
    "Q1490",
    [
      book("Norwegian Wood", "Haruki Murakami", 1987, "OL2625457W"),
      book("Convenience Store Woman", "Sayaka Murata", 2016, "OL19744024W"),
      film("Tokyo Story", "Yasujirō Ozu", 1953, 18148),
      film("Lost in Translation", "Sofia Coppola", 2003, 153),
      series("Midnight Diner", "Joji Matsuoka", 2009, 47008),
    ],
  ],
  [
    "Q8684",
    [
      book("Please Look After Mom", "Kyung-sook Shin", 2008, "OL15702773W"),
      book("Kim Jiyoung, Born 1982", "Cho Nam-joo", 2016, "OL20670294W"),
      film("Parasite", "Bong Joon Ho", 2019, 496243),
      film("The Host", "Bong Joon Ho", 2006, 1255),
      series("Reply 1988", "Shin Won-ho", 2015, 64010),
    ],
  ],
  [
    "Q1156",
    [
      book("Maximum City", "Suketu Mehta", 2004, "OL5729921W"),
      book("Midnight's Children", "Salman Rushdie", 1981, "OL457179W"),
      film("The Lunchbox", "Ritesh Batra", 2013, 191714),
      film("Salaam Bombay!", "Mira Nair", 1988, 45129),
      series("Sacred Games", "Vikramaditya Motwane and Anurag Kashyap", 2018, 79352),
    ],
  ],
  [
    "Q406",
    [
      book("Istanbul: Memories and the City", "Orhan Pamuk", 2003, "OL1019596W"),
      book("A Mind at Peace", "Ahmet Hamdi Tanpınar", 1949, "OL8911551W"),
      film("Distant", "Nuri Bilge Ceylan", 2002, 31026),
      film("Kedi", "Ceyda Torun", 2016, 392011),
      series("Ethos", "Berkun Oya", 2020, 112745),
    ],
  ],
  [
    "Q90",
    [
      book("The Hunchback of Notre-Dame", "Victor Hugo", 1831, "OL15202030W"),
      book("A Moveable Feast", "Ernest Hemingway", 1964, "OL63064W"),
      film("The 400 Blows", "François Truffaut", 1959, 147),
      film("Amélie", "Jean-Pierre Jeunet", 2001, 194),
      series("Lupin", "George Kay and François Uzan", 2021, 96677),
    ],
  ],
  [
    "Q84",
    [
      book("Mrs Dalloway", "Virginia Woolf", 1925, "OL39349W"),
      book("White Teeth", "Zadie Smith", 2000, "OL481143W"),
      film("Notting Hill", "Roger Michell", 1999, 509),
      film("Paddington", "Paul King", 2014, 116149),
      series("Sherlock", "Steven Moffat and Mark Gatiss", 2010, 19885),
    ],
  ],
  [
    "Q85",
    [
      book("Palace Walk", "Naguib Mahfouz", 1956, "OL1599742W"),
      book("The Yacoubian Building", "Alaa Al Aswany", 2002, "OL25029530W"),
      film("Cairo Station", "Youssef Chahine", 1958, 47324),
      film("In the Last Days of the City", "Tamer El Said", 2016, 381722),
      series("Al Helmeya Nights", "Ismail Abdel Hafez", 1987, 52560),
    ],
  ],
  [
    "Q5465",
    [
      book("Age of Iron", "J. M. Coetzee", 1990, "OL500447W"),
      book("'Buckingham Palace', District Six", "Richard Rive", 1986, "OL3829029W"),
      film("U-Carmen eKhayelitsha", "Mark Dornford-May", 2005, 79706),
      film("Noem My Skollie", "Daryne Joshua", 2016, 410830),
      series("Blood & Water", "Nosipho Dumisa", 2020, 103411),
    ],
  ],
  [
    "Q60",
    [
      book("The Age of Innocence", "Edith Wharton", 1920, "OL98491W"),
      book("The Catcher in the Rye", "J. D. Salinger", 1951, "OL3335245W"),
      film("Taxi Driver", "Martin Scorsese", 1976, 103),
      film("Do the Right Thing", "Spike Lee", 1989, 925),
      series("Seinfeld", "Larry David and Jerry Seinfeld", 1989, 1400),
    ],
  ],
  [
    "Q1489",
    [
      book("Where the Air Is Clear", "Carlos Fuentes", 1958, "OL872210W"),
      book("The Savage Detectives", "Roberto Bolaño", 1998, "OL712032W"),
      film("Amores perros", "Alejandro González Iñárritu", 2000, 55),
      film("Roma", "Alfonso Cuarón", 2018, 426426),
      series("The House of Flowers", "Manolo Caro", 2018, 80169),
    ],
  ],
  [
    "Q1486",
    [
      book("The Tunnel", "Ernesto Sabato", 1948, "OL617847W"),
      book("Santa Evita", "Tomás Eloy Martínez", 1995, "OL877301W"),
      film("Nine Queens", "Fabián Bielinsky", 2000, 18079),
      film("The Secret in Their Eyes", "Juan José Campanella", 2009, 25376),
      series("The Eternaut", "Bruno Stagnaro", 2025, 226362),
    ],
  ],
  [
    "Q3130",
    [
      book("The Harp in the South", "Ruth Park", 1948, "OL3192816W"),
      book("They're a Weird Mob", "Nino Culotta", 1957, "OL11437385W"),
      film("Lantana", "Ray Lawrence", 2001, 9523),
      film("Finding Nemo", "Andrew Stanton", 2003, 12),
      series("Heartbreak High", "Hannah Carroll Chapman", 2022, 158154),
    ],
  ],
]);

function book(title: string, maker: string, year: number, id: Parameters<typeof openLibraryLink>[0]): Work {
  return { kind: "book", title, maker, year, link: openLibraryLink(id) };
}

function film(title: string, maker: string, year: number, id: number): Work {
  return { kind: "film", title, maker, year, link: tmdbLink("movie", id) };
}

function series(title: string, maker: string, year: number, id: number): Work {
  return { kind: "series", title, maker, year, link: tmdbLink("tv", id) };
}
