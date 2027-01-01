import type { CityId } from "@/domain/ids";
import type { Interest, Time } from "@/domain/plan";

/** Something to do in a city. The sample plans are put together from these. */
export type Idea = {
  time: Time;
  interests: Interest[];
  /** Short enough for the title of a day, such as "the Marais". */
  name: string;
  text: string;
  /** Where it is, by the name that a map knows. Null when it is nowhere in particular. */
  place: string | null;
};

export type Ideas = {
  /** The places and the restaurants of the dossier, in the same order. */
  sights: Idea[];
  meals: Idea[];
  others: Idea[];
};

/**
 * What there is to do in each curated city. Like the dossiers, the ideas were checked in December 2026 and say what will
 * still be true in some years, so there is nothing about prices, and about opening hours only what someone would regret
 * not to know.
 */
export const IDEAS = new Map<CityId, Ideas>([
  [
    "Q1490",
    {
      sights: [
        morning(
          ["history", "buildings"],
          "Sensō-ji",
          "Sensō-ji, the city's oldest temple, before the shops on the way open.",
        ),
        morning(
          ["nature", "history"],
          "Meiji Shrine",
          "To Meiji Shrine, through a forest that was planted by hand a century ago.",
        ),
        afternoon(
          ["art", "history"],
          "the National Museum",
          "The Tokyo National Museum in Ueno Park, for swords, screens and kimonos.",
          "Tokyo National Museum",
        ),
      ],
      others: [
        morning(
          ["food", "markets"],
          "Tsukiji",
          "Breakfast in the lanes of the Tsukiji Outer Market, which stayed when the auctions moved away.",
          "Tsukiji Outer Market",
        ),
        afternoon(
          ["history", "buildings"],
          "Yanaka",
          "Yanaka, where wooden houses, temples and small shops have survived.",
        ),
        morning(
          ["art", "nature"],
          "the Nezu Museum",
          "The Nezu Museum, for old Asian art and a garden with ponds and stone lanterns.",
          "Nezu Museum",
        ),
        afternoon(["buildings"], "Omotesandō", "Along Omotesandō, where well-known architects have built the shops."),
        morning(
          ["nature"],
          "Shinjuku Gyoen",
          "Shinjuku Gyoen, where a Japanese, an English and a French garden lie side by side.",
        ),
        afternoon(["markets", "food"], "Ameyoko", "Ameyoko, the loud market street beside the railway tracks in Ueno."),
        evening(
          ["nights"],
          "Golden Gai",
          "A drink in Golden Gai, in one of the bars with room for a handful of guests.",
        ),
        afternoon(["stories"], "Jimbōchō", "Jimbōchō, whole streets of second-hand bookshops."),
        evening(
          ["buildings", "nights"],
          "the lights of Shinjuku",
          "The city lights from the Metropolitan Government Building, whose observation deck costs nothing.",
          "Tokyo Metropolitan Government Building",
        ),
      ],
      meals: [
        evening(
          ["food"],
          "Rengatei",
          "Dinner at Rengatei in Ginza, Western dishes the Japanese way since 1895.",
          "Rengatei, Ginza",
        ),
        evening(["food"], "Kanda Matsuya", "Buckwheat noodles at Kanda Matsuya, open since 1884."),
        evening(["food"], "Komagata Dozeu", "Loach hotpot at Komagata Dozeu near Asakusa, open since 1801."),
      ],
    },
  ],
  [
    "Q8684",
    {
      sights: [
        morning(
          ["history", "buildings"],
          "Gyeongbokgung",
          "Gyeongbokgung as soon as it opens, the first palace of the Joseon kings.",
        ),
        afternoon(
          ["history", "nature"],
          "Changdeokgung",
          "Changdeokgung and the Secret Garden behind it. The garden needs a ticket of its own.",
        ),
        evening(["food", "markets"], "Gwangjang Market", "Mung bean pancakes at a counter in Gwangjang Market."),
      ],
      others: [
        afternoon(
          ["history", "buildings"],
          "Bukchon",
          "The old houses of Bukchon, between two palaces. People live here, so go quietly.",
          "Bukchon Hanok Village",
        ),
        morning(
          ["markets", "food"],
          "Namdaemun Market",
          "Namdaemun Market beside the old south gate, with a bowl of noodles among the stalls.",
        ),
        evening(
          ["nature", "nights"],
          "Namsan",
          "Up Namsan at dusk, for the lights of the city from the hill with the tower.",
          "N Seoul Tower",
        ),
        afternoon(
          ["art", "buildings"],
          "the Leeum",
          "The Leeum Museum of Art, with old ceramics in one building and new art in another.",
          "Leeum Museum of Art",
        ),
        morning(
          ["nature"],
          "Bukhansan",
          "Up into Bukhansan National Park, granite peaks at the edge of the city.",
          "Bukhansan National Park",
        ),
        evening(
          ["buildings", "nights"],
          "Dongdaemun",
          "Zaha Hadid's Dongdaemun Design Plaza after dark, when its silver skin is lit.",
          "Dongdaemun Design Plaza",
        ),
        afternoon(
          ["nature"],
          "the Cheonggyecheon",
          "Down the steps to the Cheonggyecheon, a stream that runs below the streets of the centre.",
          "Cheonggyecheon Stream",
        ),
        afternoon(
          ["stories", "buildings"],
          "the Starfield Library",
          "The Starfield Library in the middle of a shopping centre, with shelves thirteen metres high.",
          "Starfield Library",
        ),
        morning(
          ["food", "markets"],
          "Noryangjin",
          "Noryangjin Fish Market: choose downstairs, and have it cooked upstairs.",
          "Noryangjin Fish Market",
        ),
        evening(["nights"], "Hongdae", "Hongdae, where students sing and dance in the street until late."),
      ],
      meals: [
        evening(
          ["food"],
          "Imun Seolnongtang",
          "Ox bone soup at Imun Seolnongtang, which has served it since about 1904.",
        ),
        morning(
          ["food"],
          "Hadongkwan",
          "Beef soup at Hadongkwan in Myeong-dong. It closes in the afternoon, so go early.",
          "Hadongkwan, Myeong-dong",
        ),
        evening(["food"], "Woo Lae Oak", "Cold Pyongyang noodles at Woo Lae Oak, open since 1946."),
      ],
    },
  ],
  [
    "Q1156",
    {
      sights: [
        morning(
          ["history", "buildings"],
          "the Gateway of India",
          "The Gateway of India, before the boats fill up.",
          "Gateway of India",
        ),
        morning(
          ["history", "art"],
          "Elephanta",
          "The ferry to Elephanta Island, whose temples were cut out of the rock.",
          "Elephanta Caves",
        ),
        afternoon(
          ["buildings", "history"],
          "the great station",
          "Chhatrapati Shivaji Maharaj Terminus, a railway station with the towers and gargoyles of a cathedral.",
          "Chhatrapati Shivaji Maharaj Terminus",
        ),
      ],
      others: [
        evening(
          ["nature"],
          "Marine Drive",
          "Marine Drive at sunset, until the lamps along the bay look like a string of pearls.",
        ),
        afternoon(
          ["markets", "food"],
          "Crawford Market",
          "Crawford Market, for fruit, nuts and spices under an old clock tower.",
        ),
        morning(
          ["buildings"],
          "the Oval Maidan",
          "Around the Oval Maidan: Victorian towers on one side, Art Deco on the other, and cricket in between.",
          "Oval Maidan",
        ),
        afternoon(
          ["art"],
          "Kala Ghoda",
          "The galleries of Kala Ghoda, beginning with the Jehangir Art Gallery.",
          "Jehangir Art Gallery",
        ),
        evening(
          ["food"],
          "Girgaon Chowpatty",
          "Bhel puri from a stall at Girgaon Chowpatty, with your feet in the sand.",
        ),
        morning(
          ["history", "art"],
          "the museum under the dome",
          "Chhatrapati Shivaji Maharaj Vastu Sangrahalaya, the city's great museum, under a wide dome.",
          "Chhatrapati Shivaji Maharaj Vastu Sangrahalaya",
        ),
        afternoon(
          ["history", "stories"],
          "Mani Bhavan",
          "Mani Bhavan, the house where Gandhi stayed when he was in the city, now a small museum.",
        ),
        afternoon(
          ["stories"],
          "Kitab Khana",
          "Kitab Khana, a bookshop near Flora Fountain, in a building some 150 years old.",
        ),
        evening(
          ["nights", "art"],
          "Nariman Point",
          "A concert or a play at the NCPA, at the tip of Nariman Point.",
          "National Centre for the Performing Arts",
        ),
        morning(
          ["nature", "history"],
          "the Kanheri Caves",
          "The Kanheri Caves, more than a hundred, cut by Buddhist monks into a hill that is now a national park.",
          "Kanheri Caves",
        ),
      ],
      meals: [
        afternoon(
          ["food"],
          "Britannia & Co.",
          "A Parsi lunch at Britannia & Co. in Ballard Estate, as there has been since 1923.",
        ),
        evening(
          ["food"],
          "Swati Snacks",
          "Gujarati snacks for dinner at Swati Snacks in Tardeo.",
          "Swati Snacks, Tardeo",
        ),
        evening(["food"], "Trishna", "Butter garlic crab at Trishna in Kala Ghoda.", "Trishna, Kala Ghoda"),
      ],
    },
  ],
  [
    "Q406",
    {
      sights: [
        morning(
          ["history", "buildings"],
          "Hagia Sophia",
          "Hagia Sophia as early as you can. It was a church, a mosque and a museum, and is a mosque again.",
        ),
        afternoon(
          ["history", "art"],
          "Topkapı Palace",
          "Topkapı Palace, courtyard after courtyard of the Ottoman sultans, high above the water.",
        ),
        afternoon(
          ["markets", "buildings"],
          "the Grand Bazaar",
          "The Grand Bazaar, to get lost among four thousand shops and drink tea.",
          "Grand Bazaar",
        ),
      ],
      others: [
        morning(
          ["markets", "food"],
          "the Spice Bazaar",
          "The Spice Bazaar, for saffron, Turkish delight and the smell of roasting coffee outside.",
          "Spice Bazaar",
        ),
        afternoon(
          ["nature", "buildings"],
          "the Bosphorus",
          "A ferry up the Bosphorus, past wooden villas and two fortresses.",
          "Eminönü",
        ),
        evening(
          ["food", "nights"],
          "Nevizade Street",
          "Small plates and rakı in one of the meyhanes on Nevizade Street.",
          "Nevizade Sokak",
        ),
        morning(
          ["history", "buildings"],
          "the Basilica Cistern",
          "Down into the Basilica Cistern, where 336 columns have stood in the water since the sixth century.",
          "Basilica Cistern",
        ),
        afternoon(
          ["art", "buildings"],
          "Istanbul Modern",
          "Istanbul Modern, new Turkish art in Renzo Piano's building on the waterfront.",
        ),
        evening(["nights"], "Kadıköy", "Over to Asia by ferry, for the bars of Kadıköy and the last boat back."),
        morning(
          ["buildings"],
          "the Süleymaniye Mosque",
          "The Süleymaniye Mosque, which Sinan built for Süleyman the Magnificent, and the view over the Golden Horn.",
          "Süleymaniye Mosque",
        ),
        afternoon(
          ["buildings", "history"],
          "Balat",
          "The steep streets and painted houses of Balat, where Greeks, Armenians and Jews once lived side by side.",
        ),
        afternoon(
          ["stories", "art"],
          "the Museum of Innocence",
          "The Museum of Innocence, which Orhan Pamuk opened for the things in his novel of the same name.",
          "Museum of Innocence",
        ),
        morning(
          ["nature"],
          "Büyükada",
          "The boat to Büyükada, the largest of the Princes' Islands, where there are hardly any cars.",
        ),
      ],
      meals: [
        afternoon(["food"], "Pandeli", "Lunch at Pandeli, in the tiled rooms above the Spice Bazaar."),
        evening(["food"], "Çiya Sofrası", "Dinner at Çiya Sofrası in Kadıköy, home cooking from all over Anatolia."),
        evening(
          ["food"],
          "Karaköy Lokantası",
          "Dinner at Karaköy Lokantası, a lunch room by day and a meyhane by night.",
        ),
      ],
    },
  ],
  [
    "Q90",
    {
      sights: [
        morning(
          ["art", "history"],
          "the Louvre",
          "The Louvre, with three things on your list and no more.",
          "Louvre Museum",
        ),
        morning(
          ["buildings", "history"],
          "Notre-Dame",
          "Notre-Dame, open again since December 2024, its stone as pale as when it was new.",
          "Notre-Dame de Paris",
        ),
        afternoon(
          ["art"],
          "the Musée d'Orsay",
          "The Musée d'Orsay: Monet, Degas and Van Gogh in a former railway station.",
          "Musée d'Orsay",
        ),
      ],
      others: [
        afternoon(
          ["history", "buildings"],
          "the Marais",
          "The Marais, as far as the arcades of the Place des Vosges, the oldest planned square in the city.",
          "Place des Vosges",
        ),
        evening(
          ["nature", "buildings"],
          "Montmartre",
          "The steps of Sacré-Cœur in Montmartre, to watch the whole city light up.",
          "Sacré-Cœur",
        ),
        morning(
          ["markets", "food"],
          "the Marché d'Aligre",
          "The Marché d'Aligre, for cheese, fruit and a glass of wine before noon.",
          "Marché d'Aligre",
        ),
        afternoon(
          ["art"],
          "the Orangerie",
          "The Musée de l'Orangerie, whose two oval rooms were made for Monet's Water Lilies.",
          "Musée de l'Orangerie",
        ),
        afternoon(
          ["nature"],
          "the Luxembourg Gardens",
          "A green chair by the pond in the Luxembourg Gardens, for as long as you like.",
          "Luxembourg Gardens",
        ),
        evening(
          ["nights"],
          "the Rue des Lombards",
          "Jazz on the Rue des Lombards, where there are three clubs within a few steps.",
          "Rue des Lombards",
        ),
        morning(
          ["buildings", "art"],
          "Sainte-Chapelle",
          "Sainte-Chapelle on a bright morning, when fifteen tall windows colour the whole room.",
        ),
        afternoon(
          ["stories"],
          "Shakespeare and Company",
          "Shakespeare and Company, the crooked English bookshop across the river from Notre-Dame.",
        ),
        morning(
          ["food"],
          "the Rue Montorgueil",
          "Breakfast along the Rue Montorgueil, past one baker and cheesemonger after another.",
          "Rue Montorgueil",
        ),
        morning(
          ["stories", "history", "nature"],
          "Père Lachaise",
          "Père Lachaise, a cemetery like a small town, where Oscar Wilde, Chopin and Édith Piaf lie.",
          "Père Lachaise Cemetery",
        ),
      ],
      meals: [
        evening(
          ["food"],
          "Bouillon Chartier",
          "Dinner at Bouillon Chartier, simple French classics in a hall from 1896.",
          "Bouillon Chartier, Grands Boulevards",
        ),
        afternoon(
          ["food", "buildings"],
          "Le Train Bleu",
          "Lunch at Le Train Bleu, under painted ceilings in the Gare de Lyon.",
        ),
        evening(
          ["food", "stories"],
          "Le Procope",
          "Dinner at Le Procope, on the spot of the café where Voltaire drank his coffee.",
        ),
      ],
    },
  ],
  [
    "Q84",
    {
      sights: [
        morning(
          ["history", "art"],
          "the British Museum",
          "The British Museum: the Rosetta Stone first, and then one floor of your choice.",
          "British Museum",
        ),
        morning(
          ["history", "buildings"],
          "the Tower",
          "The Tower of London, first the Crown Jewels and then the ravens.",
          "Tower of London",
        ),
        afternoon(
          ["art", "buildings"],
          "Tate Modern",
          "Tate Modern, new art in an old power station beside the Thames.",
        ),
      ],
      others: [
        evening(
          ["nature", "buildings"],
          "the South Bank",
          "Along the South Bank from Westminster to Tower Bridge, on foot and after dark.",
          "South Bank",
        ),
        afternoon(
          ["history", "stories"],
          "Westminster Abbey",
          "Westminster Abbey, for the kings and queens, and for the poets in their corner.",
        ),
        morning(["food", "markets"], "Borough Market", "A late breakfast from stall to stall at Borough Market."),
        afternoon(
          ["art"],
          "the National Gallery",
          "The National Gallery, which costs nothing, so stay for one room or for all of them.",
          "National Gallery",
        ),
        morning(
          ["nature"],
          "Hampstead Heath",
          "Up Parliament Hill on Hampstead Heath, where the whole skyline stands in a row.",
          "Parliament Hill",
        ),
        evening(
          ["nights", "stories"],
          "the West End",
          "A play in the West End. The booth on Leicester Square sells what is left for the day.",
          "TKTS Leicester Square",
        ),
        afternoon(
          ["markets"],
          "Portobello Road",
          "Portobello Road in Notting Hill, for antiques. Most of the stalls come on Saturdays.",
        ),
        morning(
          ["stories", "history"],
          "the British Library",
          "The British Library, where Magna Carta and Leonardo da Vinci's notebooks lie in one gallery.",
          "British Library",
        ),
        afternoon(
          ["buildings"],
          "the Barbican",
          "The high walkways of the Barbican, concrete towers around a lake.",
          "Barbican Estate",
        ),
        morning(
          ["history", "nature"],
          "Greenwich",
          "The boat to Greenwich, to stand with one foot on each side of the prime meridian.",
          "Royal Observatory Greenwich",
        ),
        evening(
          ["food", "nights"],
          "Brick Lane",
          "A salt beef bagel on Brick Lane, from a bakery that never closes.",
          "Beigel Bake, Brick Lane",
        ),
      ],
      meals: [
        evening(
          ["food"],
          "Rules",
          "Dinner at Rules in Covent Garden, British cooking since 1798.",
          "Rules Restaurant, Covent Garden",
        ),
        evening(
          ["food"],
          "St. John",
          "Dinner at St. John in Smithfield, which cooks the whole animal from nose to tail.",
          "St. John Restaurant, Smithfield",
        ),
        morning(["food"], "E. Pellicci", "A full breakfast at E. Pellicci, a family café in Bethnal Green since 1900."),
      ],
    },
  ],
  [
    "Q85",
    {
      sights: [
        morning(
          ["history", "buildings"],
          "Giza",
          "The pyramids of Giza at opening time, before the heat and the buses.",
          "Pyramids of Giza",
        ),
        afternoon(
          ["history", "art"],
          "the Grand Egyptian Museum",
          "The Grand Egyptian Museum, with everything from Tutankhamun's tomb in one place.",
          "Grand Egyptian Museum",
        ),
        evening(
          ["markets", "nights"],
          "Khan el-Khalili",
          "Khan el-Khalili after dark, when the lamps are lit and the bargaining gets serious.",
        ),
      ],
      others: [
        morning(
          ["history", "buildings"],
          "al-Muizz Street",
          "Al-Muizz Street from gate to gate, past mosques, schools and palaces of the Middle Ages.",
        ),
        evening(["nature"], "the Nile", "An hour on a felucca at sunset, when the wind on the Nile picks up.", null),
        afternoon(
          ["nature"],
          "al-Azhar Park",
          "Al-Azhar Park, a green hill that was once a heap of rubble, with the old city at its feet.",
        ),
        morning(
          ["history", "buildings"],
          "the Citadel",
          "The Citadel, which Saladin began in 1176, for the alabaster mosque and the view.",
          "Cairo Citadel",
        ),
        afternoon(
          ["history", "buildings"],
          "Old Cairo",
          "The Hanging Church in Old Cairo, built above the gate of a Roman fortress.",
          "Hanging Church",
        ),
        evening(
          ["nights", "art"],
          "Zamalek",
          "A concert at El Sawy Culturewheel in Zamalek, a stage under a bridge.",
          "El Sawy Culturewheel",
        ),
        morning(
          ["buildings", "history"],
          "Ibn Tulun",
          "The Mosque of Ibn Tulun from the ninth century, and the stairs that wind around its minaret.",
          "Mosque of Ibn Tulun",
        ),
        afternoon(
          ["markets", "art"],
          "the Street of the Tentmakers",
          "The Street of the Tentmakers beside the gate Bab Zuweila, where craftsmen sew cloth with patterns like tiles.",
          "El Khayamiya",
        ),
        afternoon(
          ["art", "history"],
          "the old Egyptian Museum",
          "The old Egyptian Museum on Tahrir Square, still full of wonders since Tutankhamun has moved out.",
          "Egyptian Museum, Tahrir Square",
        ),
        morning(
          ["stories"],
          "the Naguib Mahfouz Museum",
          "The Naguib Mahfouz Museum near al-Azhar, for the author of Palace Walk. It closes early.",
          "Naguib Mahfouz Museum",
        ),
        afternoon(
          ["food", "buildings"],
          "downtown",
          "Sugar cane juice at a stand downtown, and then along the boulevards with their balconies.",
          "Talaat Harb Square",
        ),
      ],
      meals: [
        afternoon(["food"], "Abou Tarek", "Lunch at Abou Tarek: koshary, which is rice with lentils and pasta."),
        evening(["food"], "Felfela", "Dinner at Felfela, Egyptian classics downtown.", "Felfela Restaurant, Downtown"),
        evening(
          ["food", "stories"],
          "El-Fishawy",
          "Mint tea at El-Fishawy, a café in Khan el-Khalili since 1797.",
          "El-Fishawy Café",
        ),
      ],
    },
  ],
  [
    "Q5465",
    {
      sights: [
        morning(["nature"], "Table Mountain", "Table Mountain as soon as the wind allows it, by cable car or on foot."),
        afternoon(
          ["history"],
          "Robben Island",
          "The boat to Robben Island, where Nelson Mandela was a prisoner for eighteen years.",
        ),
        afternoon(
          ["nature"],
          "Kirstenbosch",
          "Kirstenbosch, the garden of native plants, and its walkway through the tops of the trees.",
        ),
      ],
      others: [
        evening(["nature"], "Camps Bay", "Sunset on the beach at Camps Bay, with the Twelve Apostles behind you."),
        morning(["buildings", "history"], "Bo-Kaap", "The painted houses and small mosques of Bo-Kaap."),
        afternoon(
          ["art", "buildings"],
          "Zeitz MOCAA",
          "Zeitz MOCAA, new art from Africa inside a grain silo that Thomas Heatherwick has hollowed out.",
        ),
        morning(["nature"], "Lion's Head", "Up Lion's Head before breakfast. Near the top there are ladders."),
        afternoon(
          ["history", "stories"],
          "the District Six Museum",
          "The District Six Museum, which keeps the memory of a neighbourhood that apartheid tore down.",
          "District Six Museum",
        ),
        evening(["nights", "food"], "Bree Street", "Bree Street, one small restaurant and bar after another."),
        morning(
          ["nature"],
          "Cape Point",
          "The road to Cape Point, the wild end of the peninsula. Keep your lunch away from the baboons.",
        ),
        afternoon(["nature"], "Boulders Beach", "The penguins of Boulders Beach in Simon's Town."),
        morning(
          ["markets", "art"],
          "Greenmarket Square",
          "Greenmarket Square, for carvings, beads and cloth from all over Africa.",
        ),
        afternoon(
          ["food", "history"],
          "Groot Constantia",
          "A tasting at Groot Constantia, the oldest wine estate in the country.",
        ),
        afternoon(
          ["stories"],
          "Clarke's Bookshop",
          "Clarke's on Long Street, which has sold old and new books about Africa since the 1950s.",
        ),
      ],
      meals: [
        evening(["food"], "La Colombe", "Dinner at La Colombe on the Silvermist estate, for one special evening."),
        evening(["food"], "Kloof Street House", "Dinner at Kloof Street House, in the garden if it is warm."),
        afternoon(["food"], "Biesmiellah", "Lunch at Biesmiellah in Bo-Kaap, for Cape Malay cooking."),
      ],
    },
  ],
  [
    "Q60",
    {
      sights: [
        morning(
          ["art", "history"],
          "the Met",
          "The Met, five thousand years of art. Choose one wing and leave the rest for next time.",
          "The Metropolitan Museum of Art",
        ),
        afternoon(["nature"], "Central Park", "Central Park from one end to the other, about four kilometres."),
        afternoon(
          ["buildings"],
          "the Brooklyn Bridge",
          "Over the Brooklyn Bridge on foot. Come from Brooklyn, and Manhattan lies in front of you.",
          "Brooklyn Bridge",
        ),
      ],
      others: [
        morning(
          ["nature", "buildings"],
          "the High Line",
          "The High Line, a park on an old freight railway above the streets.",
          "High Line",
        ),
        evening(
          ["buildings", "nights"],
          "the Top of the Rock",
          "The lights of Manhattan from the Top of the Rock, with the Empire State Building in the picture.",
          "Top of the Rock",
        ),
        afternoon(["art"], "MoMA", "MoMA, from Van Gogh to this year.", "Museum of Modern Art"),
        morning(
          ["history"],
          "Ellis Island",
          "The ferry past the Statue of Liberty to Ellis Island, where twelve million people arrived.",
        ),
        evening(
          ["nights"],
          "the Village Vanguard",
          "Jazz at the Village Vanguard, in the same cellar since 1935.",
          "Village Vanguard",
        ),
        afternoon(
          ["buildings"],
          "Grand Central",
          "Grand Central Terminal, to look up at the stars on its ceiling.",
          "Grand Central Terminal",
        ),
        morning(
          ["markets", "food"],
          "Union Square",
          "The farmers' market on Union Square, for bread, cheese and whatever is in season.",
          "Union Square Greenmarket",
        ),
        afternoon(
          ["food"],
          "Flushing",
          "The 7 train to Flushing, for dumplings and hand-pulled noodles.",
          "Main Street, Flushing",
        ),
        afternoon(
          ["stories", "buildings"],
          "the Public Library",
          "The New York Public Library on Fifth Avenue, behind its two marble lions.",
          "New York Public Library, Fifth Avenue",
        ),
        morning(
          ["history", "stories"],
          "the Tenement Museum",
          "The Tenement Museum on the Lower East Side, the homes of families who came with nothing.",
          "Tenement Museum",
        ),
      ],
      meals: [
        afternoon(
          ["food"],
          "Katz's",
          "Pastrami on rye at Katz's, which has made it since 1888.",
          "Katz's Delicatessen",
        ),
        evening(
          ["food", "buildings"],
          "the Oyster Bar",
          "Dinner at the Grand Central Oyster Bar, under the vaults of the station since 1913.",
          "Grand Central Oyster Bar",
        ),
        evening(["food"], "Keens", "Dinner at Keens Steakhouse, under 50,000 clay pipes.", "Keens Steakhouse"),
      ],
    },
  ],
  [
    "Q1489",
    {
      sights: [
        morning(
          ["history", "art"],
          "the Museum of Anthropology",
          "The National Museum of Anthropology, and the Aztec Sun Stone in its largest hall.",
          "National Museum of Anthropology",
        ),
        afternoon(
          ["art", "stories"],
          "Frida Kahlo's house",
          "The Blue House in Coyoacán, where Frida Kahlo painted and died. Book the ticket early.",
          "Frida Kahlo Museum",
        ),
        morning(
          ["history"],
          "the Templo Mayor",
          "The Templo Mayor, the main temple of the Aztecs, found again beside the cathedral.",
          "Templo Mayor",
        ),
      ],
      others: [
        afternoon(
          ["food", "markets"],
          "Coyoacán",
          "Tostadas at the market in Coyoacán, and then a bench under the trees of the square.",
          "Mercado de Coyoacán",
        ),
        evening(
          ["food", "nights"],
          "the taquerías",
          "Tacos al pastor, standing up, wherever the queue is longest.",
          "tacos al pastor",
        ),
        afternoon(
          ["art", "buildings"],
          "the Palacio de Bellas Artes",
          "The murals by Rivera, Orozco and Siqueiros in the Palacio de Bellas Artes.",
          "Palacio de Bellas Artes",
        ),
        morning(["nature"], "Xochimilco", "A painted boat on the canals of Xochimilco, among floating gardens."),
        evening(
          ["nights"],
          "the Arena México",
          "Lucha libre at the Arena México, wrestling with masks and somersaults.",
          "Arena México",
        ),
        afternoon(
          ["nature", "history"],
          "Chapultepec",
          "Up through the woods of Chapultepec to the castle, for the view along the Reforma.",
          "Chapultepec Castle",
        ),
        morning(
          ["buildings", "art"],
          "Luis Barragán's house",
          "Luis Barragán's house, pink walls and golden light. The tickets go weeks ahead.",
          "Casa Luis Barragán",
        ),
        morning(
          ["history", "buildings"],
          "Teotihuacan",
          "Teotihuacan, two great pyramids and a long avenue, an hour from the city.",
        ),
        afternoon(
          ["stories", "buildings"],
          "the Biblioteca Vasconcelos",
          "The Biblioteca Vasconcelos, where the shelves hang from the ceiling around the skeleton of a whale.",
          "Biblioteca Vasconcelos",
        ),
        morning(
          ["markets", "art"],
          "La Ciudadela",
          "The craft market La Ciudadela, for pottery, silver and woven wool.",
          "Mercado de Artesanías La Ciudadela",
        ),
        morning(
          ["art", "buildings"],
          "the university",
          "The library of the UNAM, covered on all sides with Juan O'Gorman's mosaics.",
          "Biblioteca Central UNAM",
        ),
        evening(["nights"], "Plaza Garibaldi", "A song from the mariachis on Plaza Garibaldi."),
      ],
      meals: [
        afternoon(["food"], "Contramar", "Lunch at Contramar in Roma Norte, for tuna tostadas."),
        evening(["food"], "Café de Tacuba", "Dinner at Café de Tacuba, Mexican classics in the old centre since 1912."),
        morning(
          ["food"],
          "El Cardenal",
          "Breakfast at El Cardenal, with hot chocolate and sweet bread.",
          "El Cardenal, Centro Histórico",
        ),
      ],
    },
  ],
  [
    "Q1486",
    {
      sights: [
        evening(
          ["nights", "buildings"],
          "the Teatro Colón",
          "An evening at the Teatro Colón, an opera house known for its sound. By day there are tours.",
          "Teatro Colón",
        ),
        morning(
          ["history", "stories"],
          "the Recoleta Cemetery",
          "Recoleta Cemetery, a city of marble tombs, among them Eva Perón's.",
          "Recoleta Cemetery",
        ),
        afternoon(["art"], "the MALBA", "The MALBA in Palermo, Latin American art from Frida Kahlo to today.", "MALBA"),
      ],
      others: [
        morning(
          ["markets", "history"],
          "San Telmo",
          "San Telmo, on Sundays for the antiques fair, on other days for the old market hall.",
          "Mercado de San Telmo",
        ),
        afternoon(
          ["stories", "buildings"],
          "El Ateneo",
          "El Ateneo Grand Splendid, a bookshop in a theatre, with a café on the stage.",
          "El Ateneo Grand Splendid",
        ),
        evening(
          ["nights"],
          "a milonga",
          "A milonga, where people dance tango for themselves and not for a show.",
          "milonga",
        ),
        morning(
          ["history"],
          "the Plaza de Mayo",
          "The Plaza de Mayo, in front of the pink palace from whose balcony Eva Perón spoke.",
          "Plaza de Mayo",
        ),
        afternoon(
          ["nature"],
          "the parks of Palermo",
          "The rose garden and the lakes in the parks of Palermo.",
          "Rosedal de Palermo",
        ),
        afternoon(
          ["buildings", "stories"],
          "the Palacio Barolo",
          "The Palacio Barolo, an office tower that climbs from hell to heaven like Dante's Divine Comedy.",
          "Palacio Barolo",
        ),
        morning(
          ["nature"],
          "the Costanera Sur",
          "The reserve at Costanera Sur, lagoons and birds behind the towers of Puerto Madero.",
          "Reserva Ecológica Costanera Sur",
        ),
        afternoon(
          ["buildings", "art"],
          "La Boca",
          "The painted tin houses of Caminito in La Boca, while it is light.",
          "Caminito",
        ),
        morning(
          ["art"],
          "the Bellas Artes",
          "The Museo Nacional de Bellas Artes in Recoleta, for Argentina's own painters.",
          "Museo Nacional de Bellas Artes",
        ),
        afternoon(
          ["food"],
          "the Costanera",
          "Choripán with chimichurri from a grill beside the river.",
          "Costanera Sur",
        ),
      ],
      meals: [
        evening(
          ["food"],
          "Don Julio",
          "Dinner at Don Julio, the grill in Palermo that everyone wants to get into. Book early.",
          "Don Julio, Palermo",
        ),
        evening(
          ["food"],
          "Güerrín",
          "Pizza at Güerrín on Avenida Corrientes, standing at the counter.",
          "Güerrín, Avenida Corrientes",
        ),
        afternoon(
          ["food", "stories"],
          "Café Tortoni",
          "Hot chocolate and churros at Café Tortoni, a coffeehouse since 1858.",
        ),
      ],
    },
  ],
  [
    "Q3130",
    {
      sights: [
        afternoon(
          ["buildings", "art"],
          "the Opera House",
          "The Opera House, first all the way around it, and then inside.",
          "Sydney Opera House",
        ),
        afternoon(
          ["nature"],
          "the Botanic Garden",
          "The Royal Botanic Garden, from its gates down to the harbour.",
          "Royal Botanic Garden",
        ),
        morning(
          ["nature"],
          "the coast",
          "The path from Bondi to Coogee, six kilometres along the cliffs. Take something to swim in.",
          "Bondi to Coogee walk",
        ),
      ],
      others: [
        evening(
          ["nature", "buildings"],
          "Mrs Macquarie's Chair",
          "The bridge and the Opera House against the sunset, from Mrs Macquarie's Chair.",
        ),
        morning(
          ["history", "buildings"],
          "The Rocks",
          "The Rocks, where the convicts' town began, now lanes between sandstone walls.",
        ),
        afternoon(
          ["art", "history"],
          "the Art Gallery",
          "The Art Gallery of New South Wales, beginning with Aboriginal and Torres Strait Islander art.",
          "Art Gallery of New South Wales",
        ),
        morning(
          ["nature"],
          "Manly",
          "The ferry to Manly, half an hour across the harbour, and a morning at the beach.",
          "Manly Wharf",
        ),
        evening(
          ["nights"],
          "Newtown",
          "King Street in Newtown, for small bars and live bands.",
          "King Street, Newtown",
        ),
        morning(
          ["markets", "food"],
          "the fish market",
          "Breakfast at the Sydney Fish Market, in its new building on Blackwattle Bay.",
          "Sydney Fish Market",
        ),
        afternoon(
          ["stories", "buildings"],
          "the State Library",
          "The State Library on Macquarie Street, and its old reading room.",
          "State Library of New South Wales",
        ),
        morning(
          ["buildings"],
          "the Harbour Bridge",
          "Over the Harbour Bridge on foot, by the path along its eastern side.",
          "Sydney Harbour Bridge",
        ),
        evening(
          ["food", "nights"],
          "Spice Alley",
          "Spice Alley in Chippendale, small kitchens from half of Asia under yellow lanterns.",
        ),
        morning(
          ["nature"],
          "the Blue Mountains",
          "The train to Katoomba in the Blue Mountains, for the rocks called the Three Sisters.",
          "Three Sisters, Katoomba",
        ),
      ],
      meals: [
        evening(
          ["food", "buildings"],
          "Bennelong",
          "Dinner at Bennelong, under the sails of the Opera House.",
          "Bennelong Restaurant",
        ),
        afternoon(
          ["food"],
          "Icebergs",
          "Lunch at Icebergs, above the sea pool at Bondi Beach.",
          "Icebergs Dining Room, Bondi Beach",
        ),
        evening(
          ["food"],
          "Harry's",
          "A meat pie from Harry's Café de Wheels in Woolloomooloo, here since 1938.",
          "Harry's Café de Wheels, Woolloomooloo",
        ),
      ],
    },
  ],
]);

/** What can be done anywhere, for the cities that people add and for long stays. A map finds the nearest one of each. */
export const IDEAS_ANYWHERE: Idea[] = [
  morning(
    ["history", "buildings"],
    "the old centre",
    "The oldest streets on foot, before the day gets loud.",
    "old town",
  ),
  afternoon(["art"], "the museum", "The best-known museum, with one floor on your list and no more.", "museum"),
  evening(
    ["food"],
    "dinner around the corner",
    "Dinner around the corner, at the place with the shortest menu.",
    "restaurant",
  ),
  morning(["markets", "food"], "the market", "The main market, for breakfast and a look at what grows here.", "market"),
  afternoon(["nature"], "the park", "The largest park, with a book and nothing else to do.", "park"),
  evening(["nature", "buildings"], "the view", "The view from the highest point, as the lights come on.", "viewpoint"),
  morning(
    ["history"],
    "the city museum",
    "The museum of the city's own history, to understand all the rest.",
    "history museum",
  ),
  afternoon(["stories"], "the bookshop", "A bookshop, for something by an author from here.", "bookshop"),
  evening(["nights"], "live music", "A concert, whatever is on tonight.", "live music"),
  morning(["nature"], "the way out of town", "Out of the city by train or bus, to the nearest hills or water.", null),
  afternoon(
    ["buildings"],
    "the postcard",
    "The building on every postcard, and the streets behind it, which are on none.",
    "landmark",
  ),
  evening(["stories"], "the cinema", "A film in the cinema, best of all one that was made here.", "cinema"),
  morning(["art"], "the galleries", "Two or three small galleries, for what people are making now.", "art gallery"),
  afternoon(["markets"], "the small shops", "A street of small shops, for one thing to take home.", null),
  evening(["nights", "food"], "the old bar", "One drink in a bar that has been there for decades.", "bar"),
  afternoon(["food"], "a long lunch", "A long lunch where the neighbourhood eats.", "restaurant"),
];

function morning(interests: Interest[], name: string, text: string, place: string | null = name): Idea {
  return { time: "morning", interests, name, text, place };
}

function afternoon(interests: Interest[], name: string, text: string, place: string | null = name): Idea {
  return { time: "afternoon", interests, name, text, place };
}

function evening(interests: Interest[], name: string, text: string, place: string | null = name): Idea {
  return { time: "evening", interests, name, text, place };
}
