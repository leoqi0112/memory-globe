# Memory Globe

An atlas of where you have been and where you want to go. It keeps everything in your own browser. What you record only
leaves it when you ask Claude to plan a trip or to write about one, or export it yourself. You can try it at
https://leoqi0112.github.io/memory-globe/.

![The globe with the glowing route from London to Cairo, between the list of cities and the panel of Istanbul](docs/memory-globe.webp)

It begins with twelve cities and some sample travels on a cartoon Earth, and flies to the city you choose. A plane draws the
route of each trip as a streak of light: a whole one for a trip you have made, a dashed one for a trip you are planning.
Beside the globe, each city has a small 3D model: the Eiffel Tower for Paris, the Blue Mosque for Istanbul. Each of the
twelve cities comes with a few places to see, stay and eat, and with books, films and series that belong to it. The search
finds more than 9,000 other places to add. About sixty more of them have a landmark of their own, and all others look like
towns in their part of the world.

## Run it

Needs Node 26 or later and, for the browser tests, Google Chrome.

```sh
npm install
npm run dev
```

Then open http://127.0.0.1:3000. Browsers keep data separately for each address, so `localhost:3000` forwards there, and
the app refuses to start rather than move to another port.

For everyday use, `npm run build` followed by `npm run start` is faster. Stop the app before you build it or run the
browser tests, and start it again afterwards: both replace the files it is serving.

## Keep your journal

Open a city and press Visited or Wishlist. A visit can have dates, as exact as you remember them, a rating and a note. All
of it is saved as you type. What you delete can be brought back until you close the page.

At the end of the list you can export your atlas as a file and import such a file again: to keep a copy, or to carry your
atlas to another browser. You can also remove the sample travels there. Those that you have changed are yours, and stay.

Do export a copy now and then, because browsers can clear what they have stored.
[Safari does](https://webkit.org/tracking-prevention/) once you have used it for seven days without opening the site, unless
you have added the site to your Home Screen or Dock.

## Put trips together

Under Trips, press New trip and choose one city after another: on the globe, in the list or by name. Each becomes the next
stop, and you can move the stops up and down or take them out. A trip is called after its first and last stop until you
give it a name. It can have dates and notes, and it is either planned or completed. Whoever has completed a trip was in
all of its cities, so they count as visited. A planned one has a link to the directions in Google Maps for each leg.

Click the route of a trip on the globe to open it. Where a trip leads so far around the Earth that no side of the globe
shows all of it, the camera goes along with the plane.

## Have the days planned

Open a planned trip and press Plan the days. The Trip Architect asks how long you will be away, how much you want to do in a
day and what you like. It shares out the days between your stops and fills them. You see the result below each stop and on
the globe before you decide whether to keep it, to adjust your wishes or to discard it. Open a day to read about it, and the
globe flies there. The plan stays with the trip until you remove it or have another one made.

## Have the story written

Open a completed trip and press Write the story. The Trip Historian turns the dates, stars and notes of the trip into a
story with its highlights, which you can copy or save as a Markdown file. What it was made from stands right below it.

## Let Claude do both

Without access to Claude you get samples, and they are labelled as such. The app itself puts a plan together from its own
list of places, or a story from your own words, without any AI.

For more than that, the app on your own computer needs an account at the [Claude Console](https://platform.claude.com),
which pays for every request. Sign in once and start the app again:

```sh
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
```

A key can also stand in a file called `.env.local`, which is never committed. `.env.example` shows how.

- Claude gets to see only what a request needs, and only when you press the button. For a plan, that is the stops, the first
  day, your wishes and the notes of the trip. For a story, it is the name, the dates, the stops, the stars and the notes.
- The app asks Claude Opus 5.6. That model needs an account whose data Anthropic may keep for 30 days. Should its safety
  checks decline a request, another Claude model answers.
- When a request fails, the app says why. It never gives you a sample instead.
- To see the samples although there is access to Claude, start the app with `MEMORY_GLOBE_AI=sample npm run dev`.

## Look back

Timeline lists your years with their cities and completed trips. Choose a year to see it on the globe, or let all of them
go by one after another. Only visits and trips with a date can appear there; the year alone is enough.

## Collect points and badges

Each city you have visited is worth 100 XP. The first one in a country adds 50 and the first one on a continent 100, and a
completed trip is worth another 50. Under Badges there are twelve to collect, from City Hopper to Trip Planner. Each has
three stars, and each star is worth 50 XP. All of them together make up your level.

None of this is saved, because it follows from your atlas: whatever you delete there takes its XP with it. The sample
travels count as well, until you remove them.

## See it on the web

Every push to `main` is checked, built and published at https://leoqi0112.github.io/memory-globe/ by
`.github/workflows/pages.yml`. Anyone can open the site, but what they record stays in their own browser. That also means
your phone and your computer each have their own atlas, and so do the app on your computer and the published site, even in
the same browser. An exported file carries one to the other. Browsers store data per address, so other sites published from
the same GitHub account can read what is stored here.

GitHub Pages only serves files, and asking Claude needs a server. So the published site only has the samples.

## Check it

```sh
npm run typecheck
npm run lint
npm run test           # rules, storage and what the app says to Claude
npm run test:browser   # builds the app, then tests it in Chrome at desktop and phone size

BASE_URL=https://leoqi0112.github.io/memory-globe/ npm run test:browser   # tests the published site
```

No test ever asks Claude. They answer in its place, so they cost nothing.

## Find your way around

| Folder                    | What it holds                                                                             |
| ------------------------- | ----------------------------------------------------------------------------------------- |
| `src/domain`              | What a city, visit, trip and wish are, their rules, and those of the game. No screens.    |
| `src/data`                | The curated cities, what the app says about them, the sample travels, and all the places. |
| `src/culture`             | `CultureSource`, the one interface that books, films and series come through.             |
| `src/storage`             | `AtlasRepository`, the one interface the app saves through, its engines, and backups.     |
| `src/ai`                  | What both assistants are asked, how their answers are checked, and the samples.           |
| `src/features/atlas`      | The screens and the state behind them.                                                    |
| `src/features/assistants` | The screens of the Trip Architect and the Trip Historian, and the work they are doing.    |
| `src/features/globe`      | The Earth, the models of the cities, the routes, and where the camera and the planes go.  |
| `app`                     | The page, its fonts, its colours and its layout.                                          |
| `app/api`                 | The small server that asks Claude. It only answers to the app on the same computer.       |
| `scripts`                 | Make the maps of the Earth and the list of places. Only needed to change these.           |
| `tests`                   | For the rules, and for the app in a real browser, where they also look at the globe.      |

The globe is a cartoon of the real Earth. Its coasts, lakes and rivers come from
[Natural Earth](https://www.naturalearthdata.com), and have been made rounder. Mountains stand and the sea is deep where
[ETOPO 2022](https://www.ncei.noaa.gov/products/etopo-global-relief-model) by NOAA has it so, and forests, grass, deserts and
ice lie where [Blue Marble](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/) by NASA Earth
Observatory shows them. `scripts/pack-earth.mjs` has turned all of that into the small maps in `src/features/globe/earth`,
together with the rivers and a list of everything that stands on the land. [MapLibre](https://maplibre.org) moves the camera
and draws the names. All of this is part of the app, so it needs neither a map service nor a key.

Where the graphics are slow, the Earth does not turn by itself, its sea rests whenever the camera does, and it is a little
less sharp while it moves. Once it stands still, it is as sharp as everywhere. `src/features/globe/effort.ts` finds out how
long a picture takes, and decides that.

Mountains, trees, planes and landmarks have no files of their own. They are put together from simple shapes in
`src/features/globe/mountains.ts`, `nature.ts`, `plane-model.ts` and `landmarks`. To give a city a landmark, write a function
there that returns one, and name it under the city's id in `landmarks/index.ts`.

The list of places is part of it too. It comes from Natural Earth and [Wikidata](https://www.wikidata.org), whose data
anyone may use freely. The search puts those places first that the most languages of Wikipedia and Wikivoyage have a page
about.

Apart from Claude, the app asks no other site for anything. Links to Google Maps, the Michelin Guide, Open Library and TMDB
open in a new tab, and only when you follow them.

After changing the sample travels, clear the browser's data for the address you use to see the new ones.

What the app says about the twelve cities was checked in the month that `src/data/dossiers.ts` names. Restaurants and
hotels close, so check them again from time to time. To take books, films and series from a public API instead, implement
`CultureSource` and name it in `src/culture/source.ts`. The screens already wait for an answer, and do without
one if none comes.

What Claude is told to do is in `src/ai/prompts.ts`, and which model does it in `src/ai/claude.ts`. The app checks every
answer before you see it: a plan has to have all its days and stops, and a story a chapter for each stop with a note.

To keep journals in a database instead, implement `AtlasRepository`, add it to the list in
`tests/unit/repository.test.ts`, which every implementation has to pass, and return it from
`src/storage/open-storage.ts`.
