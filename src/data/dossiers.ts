import type { PartialDate } from "@/domain/dates";
import type { Dossier } from "@/domain/dossier";
import type { CityId } from "@/domain/ids";

/** When all of this was last checked. Restaurants and hotels close, so it is shown beside them. */
export const DOSSIERS_CHECKED: PartialDate = "2026-12";

/** A few well-known places in each curated city. The notes say what will still be true in some years. */
export const DOSSIERS = new Map<CityId, Dossier>([
  [
    "Q1490",
    {
      places: [
        { name: "Sensō-ji", note: "The city's oldest temple, in Asakusa" },
        { name: "Meiji Shrine", note: "Shinto shrine in Shibuya, for Emperor Meiji and his wife" },
        { name: "Tokyo National Museum", note: "Japan's oldest national museum, in Ueno Park" },
      ],
      stays: [
        { name: "The Tokyo Station Hotel", note: "Inside the station building since 1915" },
        { name: "Ryokan Sawanoya", note: "A small family-run inn in Yanaka" },
      ],
      restaurants: [
        { name: "Rengatei", note: "Western dishes in Ginza since 1895", mapQuery: "Rengatei, Ginza, Tokyo" },
        { name: "Kanda Matsuya", note: "Buckwheat noodles since 1884" },
        { name: "Komagata Dozeu", note: "Loach hotpot near Asakusa since 1801" },
      ],
      michelin: { lists: "restaurants", path: "/us/en/tokyo-region/tokyo/restaurants" },
    },
  ],
  [
    "Q8684",
    {
      places: [
        { name: "Gyeongbokgung", note: "First palace of the Joseon kings, from 1395" },
        { name: "Changdeokgung", note: "Palace with a secret garden, from 1405" },
        { name: "Gwangjang Market", note: "Street food in one of the country's oldest markets" },
      ],
      stays: [
        { name: "The Westin Josun Seoul", note: "Successor to the Chosun Hotel of 1914" },
        { name: "Rakkojae", note: "Traditional houses in Bukchon Hanok Village", mapQuery: "Rakkojae, Bukchon, Seoul" },
      ],
      restaurants: [
        { name: "Imun Seolnongtang", note: "Ox bone soup since about 1904" },
        { name: "Hadongkwan", note: "Beef soup in Myeong-dong since 1939", mapQuery: "Hadongkwan, Myeong-dong, Seoul" },
        { name: "Woo Lae Oak", note: "Cold Pyongyang noodles since 1946" },
      ],
      michelin: { lists: "restaurants", path: "/us/en/seoul-capital-area/kr-seoul/restaurants" },
    },
  ],
  [
    "Q1156",
    {
      places: [
        { name: "Gateway of India", note: "Arch on the harbour, completed in 1924" },
        { name: "Elephanta Caves", note: "Rock-cut temples on an island in the harbour" },
        { name: "Chhatrapati Shivaji Maharaj Terminus", note: "Indo-Gothic station, a World Heritage Site" },
      ],
      stays: [
        { name: "The Taj Mahal Palace", note: "Beside the Gateway of India since 1903" },
        { name: "Abode Bombay", note: "Boutique hotel in an old Colaba building" },
      ],
      restaurants: [
        { name: "Britannia & Co.", note: "Parsi lunches in Ballard Estate since 1923" },
        {
          name: "Swati Snacks",
          note: "Gujarati snacks in Tardeo since 1963",
          mapQuery: "Swati Snacks, Tardeo, Mumbai",
        },
        { name: "Trishna", note: "Butter garlic crab in Kala Ghoda", mapQuery: "Trishna, Kala Ghoda, Mumbai" },
      ],
      michelin: { lists: "hotels", path: "/us/en/hotels-stays/mumbai" },
    },
  ],
  [
    "Q406",
    {
      places: [
        { name: "Hagia Sophia", note: "Church, museum and mosque, completed in 537" },
        { name: "Topkapı Palace", note: "Palace of the Ottoman sultans, begun in 1459" },
        { name: "Grand Bazaar", note: "Covered market with over 4,000 shops" },
      ],
      stays: [
        { name: "Pera Palace Hotel", note: "Built for Orient Express passengers in the 1890s" },
        { name: "Hotel Empress Zoe", note: "Small hotel with a garden in Sultanahmet" },
      ],
      restaurants: [
        { name: "Pandeli", note: "Tiled rooms above the Spice Bazaar" },
        { name: "Çiya Sofrası", note: "Anatolian home cooking in Kadıköy" },
        { name: "Karaköy Lokantası", note: "Lunch room by day, meyhane by night" },
      ],
      michelin: { lists: "restaurants", path: "/en/tr/istanbul-province/istanbul/restaurants" },
    },
  ],
  [
    "Q90",
    {
      places: [
        { name: "Louvre", note: "Home of the Mona Lisa, beside the Seine", mapQuery: "Louvre Museum, Paris" },
        { name: "Notre-Dame de Paris", note: "Gothic cathedral, open again since December 2024" },
        { name: "Musée d'Orsay", note: "Impressionists in a former railway station" },
      ],
      stays: [
        { name: "Ritz Paris", note: "On the Place Vendôme since 1898" },
        {
          name: "L'Hôtel",
          note: "Where Oscar Wilde spent his last months",
          mapQuery: "L'Hôtel, 13 Rue des Beaux-Arts, Paris",
        },
      ],
      restaurants: [
        {
          name: "Bouillon Chartier",
          note: "Simple French classics since 1896",
          mapQuery: "Bouillon Chartier, Grands Boulevards, Paris",
        },
        { name: "Le Train Bleu", note: "Painted halls inside the Gare de Lyon" },
        { name: "Le Procope", note: "On the spot of a café that opened in 1686" },
      ],
      michelin: { lists: "restaurants", path: "/us/en/ile-de-france/paris/restaurants" },
    },
  ],
  [
    "Q84",
    {
      places: [
        { name: "British Museum", note: "Human history and culture, in Bloomsbury" },
        { name: "Tower of London", note: "Riverside fortress and home of the Crown Jewels" },
        { name: "Tate Modern", note: "Modern art in a former power station" },
      ],
      stays: [
        { name: "The Savoy", note: "Grand hotel on the Strand since 1889" },
        { name: "Hazlitt's", note: "In a Soho house from 1718", mapQuery: "Hazlitt's Hotel, Soho, London" },
      ],
      restaurants: [
        {
          name: "Rules",
          note: "British cooking since 1798, in Covent Garden",
          mapQuery: "Rules Restaurant, Covent Garden, London",
        },
        {
          name: "St. John",
          note: "Nose-to-tail cooking in Smithfield since 1994",
          mapQuery: "St. John Restaurant, Smithfield, London",
        },
        { name: "E. Pellicci", note: "Family-run café in Bethnal Green since 1900" },
      ],
      michelin: { lists: "restaurants", path: "/gb/en/greater-london/london/restaurants" },
    },
  ],
  [
    "Q85",
    {
      places: [
        { name: "Pyramids of Giza", note: "Three great pyramids and the Sphinx" },
        { name: "Grand Egyptian Museum", note: "Tutankhamun's treasures, near the pyramids" },
        { name: "Khan el-Khalili", note: "Bazaar in the historic centre" },
      ],
      stays: [
        { name: "Marriott Mena House", note: "Beside the pyramids since 1886" },
        { name: "Cairo Marriott Hotel", note: "Built around a palace of 1869, in Zamalek" },
      ],
      restaurants: [
        { name: "Abou Tarek", note: "Koshary, which is rice with lentils and pasta" },
        { name: "Felfela", note: "Egyptian classics downtown", mapQuery: "Felfela Restaurant, Downtown, Cairo" },
        { name: "El-Fishawy Café", note: "In Khan el-Khalili since 1797" },
      ],
      michelin: { lists: "hotels", path: "/us/en/hotels-stays/cairo" },
    },
  ],
  [
    "Q5465",
    {
      places: [
        { name: "Table Mountain", note: "Flat summit above the city, by cable car or on foot" },
        { name: "Robben Island", note: "Where Nelson Mandela was imprisoned" },
        { name: "Kirstenbosch", note: "Native plants on the slopes of Table Mountain" },
      ],
      stays: [
        {
          name: "Mount Nelson",
          note: "The pink grand hotel, open since 1899",
          mapQuery: "Mount Nelson Hotel, Cape Town",
        },
        { name: "The Silo", note: "In a former grain silo at the Waterfront", mapQuery: "The Silo Hotel, Cape Town" },
      ],
      restaurants: [
        { name: "La Colombe", note: "Fine dining on the Silvermist estate, Constantia" },
        { name: "Kloof Street House", note: "In an old house with a garden" },
        { name: "Biesmiellah", note: "Cape Malay cooking in Bo-Kaap" },
      ],
      michelin: { lists: "hotels", path: "/en/hotels-stays/cape-town" },
    },
  ],
  [
    "Q60",
    {
      places: [
        { name: "The Metropolitan Museum of Art", note: "Five thousand years of art, on Fifth Avenue" },
        { name: "Central Park", note: "The first landscaped park in the United States" },
        { name: "Brooklyn Bridge", note: "Across the East River since 1883" },
      ],
      stays: [
        { name: "The Carlyle", note: "Art Deco on the Upper East Side since 1930" },
        { name: "Hotel Chelsea", note: "Home to artists and musicians, built in the 1880s" },
      ],
      restaurants: [
        { name: "Katz's Delicatessen", note: "Pastrami on rye since 1888" },
        { name: "Grand Central Oyster Bar", note: "Under the vaults of the station since 1913" },
        { name: "Keens Steakhouse", note: "Steaks under 50,000 clay pipes, since 1885" },
      ],
      michelin: { lists: "restaurants", path: "/us/en/new-york-state/new-york/restaurants" },
    },
  ],
  [
    "Q1489",
    {
      places: [
        { name: "National Museum of Anthropology", note: "Pre-Columbian Mexico, in Chapultepec Park" },
        { name: "Frida Kahlo Museum", note: "The painter's Blue House in Coyoacán" },
        { name: "Templo Mayor", note: "Main temple of the Aztec capital, by the Zócalo" },
      ],
      stays: [
        { name: "Gran Hotel Ciudad de México", note: "Stained-glass ceiling by the Zócalo" },
        { name: "Camino Real Polanco", note: "Ricardo Legorreta's colourful hotel of 1968" },
      ],
      restaurants: [
        { name: "Contramar", note: "Seafood in Roma Norte since 1998" },
        { name: "Café de Tacuba", note: "Mexican classics in the old centre since 1912" },
        {
          name: "El Cardenal",
          note: "Famous breakfasts, since 1969",
          mapQuery: "El Cardenal, Centro Histórico, Mexico City",
        },
      ],
      michelin: { lists: "restaurants", path: "/us/en/ciudad-de-mexico/restaurants" },
    },
  ],
  [
    "Q1486",
    {
      places: [
        { name: "Teatro Colón", note: "Opera house known for its acoustics" },
        { name: "Recoleta Cemetery", note: "City of tombs, among them Eva Perón's" },
        { name: "MALBA", note: "Latin American art in Palermo" },
      ],
      stays: [
        { name: "Alvear Palace Hotel", note: "Grand hotel in Recoleta since 1932" },
        { name: "Faena Hotel", note: "In a former grain store at Puerto Madero" },
      ],
      restaurants: [
        {
          name: "Don Julio",
          note: "Neighbourhood grill in Palermo since 1999",
          mapQuery: "Parrilla Don Julio, Buenos Aires",
        },
        { name: "Güerrín", note: "Pizza on Avenida Corrientes since 1932", mapQuery: "Pizzería Güerrín, Buenos Aires" },
        { name: "Café Tortoni", note: "Coffeehouse on Avenida de Mayo since 1858" },
      ],
      michelin: {
        lists: "restaurants",
        path: "/us/en/ciudad-autonoma-de-buenos-aires/buenos-aires_7770009/restaurants",
      },
    },
  ],
  [
    "Q3130",
    {
      places: [
        { name: "Sydney Opera House", note: "Jørn Utzon's shells on the harbour, opened in 1973" },
        { name: "Royal Botanic Garden", note: "Harbourside garden, open since 1816" },
        { name: "Bondi to Coogee walk", note: "Coastal path from beach to beach, about 6 km" },
      ],
      stays: [
        { name: "Park Hyatt Sydney", note: "On the water, facing the Opera House" },
        { name: "The Grace Hotel", note: "Art Deco landmark on York Street" },
      ],
      restaurants: [
        { name: "Bennelong", note: "Under the sails of the Opera House", mapQuery: "Bennelong Restaurant, Sydney" },
        { name: "Icebergs Dining Room", note: "Above the sea pool at Bondi Beach" },
        {
          name: "Harry's Café de Wheels",
          note: "Meat pies at Woolloomooloo since 1938",
          mapQuery: "Harry's Café de Wheels, Woolloomooloo, Sydney",
        },
      ],
      michelin: { lists: "hotels", path: "/en/hotels-stays/sydney" },
    },
  ],
]);
