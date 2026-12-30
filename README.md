# Memory Globe

An atlas of where you have been and where you want to go. It keeps everything in your own browser and sends nothing away.

It begins with twelve cities and some sample travels on a globe, and flies to the city you choose. A paper plane draws the
route of each trip: a whole line for one you have made, a dashed one for one you are planning. Each of the twelve cities
comes with a few places to see, stay and eat, and with books, films and series that belong to it. The search finds more
than 9,000 other places to add.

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

Click the line of a trip on the globe to open it. Where a trip leads so far around the Earth that no side of the globe
shows all of it, the camera goes along with the plane.

## Look back

Timeline lists your years with their cities and completed trips. Choose a year to see it on the globe, or let all of them
go by one after another. Only visits and trips with a date can appear there; the year alone is enough.

## See it on the web

Every push to `main` is checked, built and published at https://leoqi0112.github.io/memory-globe/ by
`.github/workflows/pages.yml`. Anyone can open the site, but what they record stays in their own browser. That also means
your phone and your computer each have their own atlas, and so do the app on your computer and the published site, even in
the same browser. An exported file carries one to the other. Browsers store data per address, so other sites published from
the same GitHub account can read what is stored here.

GitHub Pages only serves files. Anything that needs a server, as live AI requests will, works only in the app on your own
computer.

## Check it

```sh
npm run typecheck
npm run lint
npm run test           # rules and storage
npm run test:browser   # builds the app, then tests it in Chrome at desktop and phone size

BASE_URL=https://leoqi0112.github.io/memory-globe/ npm run test:browser   # tests the published site
```

## Find your way around

| Folder               | What it holds                                                                             |
| -------------------- | ----------------------------------------------------------------------------------------- |
| `src/domain`         | What a city, visit, trip and wish are, and the rules they follow. No storage, no screens. |
| `src/data`           | The curated cities, what the app says about them, the sample travels, and all the places. |
| `src/culture`        | `CultureSource`, the one interface that books, films and series come through.             |
| `src/storage`        | `AtlasRepository`, the one interface the app saves through, its engines, and backups.     |
| `src/features/atlas` | The screens and the state behind them.                                                    |
| `src/features/globe` | The Earth, its sea and the routes: how they look, and where camera and planes go.         |
| `app`                | The page, its fonts, its colours and its layout.                                          |
| `scripts`            | Pack the maps of the Earth and the list of places. Only needed to change these.           |

The globe is a relief of the real Earth. Its heights and depths come from
[ETOPO 2022](https://www.ncei.noaa.gov/products/etopo-global-relief-model) by NOAA, its colours from
[Blue Marble](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/) by NASA Earth Observatory, and
its coasts from [Natural Earth](https://www.naturalearthdata.com). From so far away nobody could see mountains as high as
they really are, so they are drawn up to 21 times as high. [MapLibre](https://maplibre.org) moves the camera and draws the
marks and names. All of this is part of the app, so it needs neither a map service nor a key.

The list of places is part of it too. It comes from Natural Earth and [Wikidata](https://www.wikidata.org), whose data
anyone may use freely. The search puts those places first that the most languages of Wikipedia and Wikivoyage have a page
about.

The app itself asks no other site for anything. Links to Google Maps, the Michelin Guide, Open Library and TMDB open in a
new tab, and only when you follow them.

After changing the sample travels, clear the browser's data for the address you use to see the new ones.

What the app says about the twelve cities was checked in the month that `src/data/dossiers.ts` names. Restaurants and
hotels close, so check them again from time to time. To take books, films and series from a public API instead, implement
`CultureSource` and name it in `src/features/atlas/use-works.ts`. The screens already wait for an answer, and do without
one if none comes.

To keep journals in a database instead, implement `AtlasRepository`, add it to the list in
`tests/unit/repository.test.ts`, which every implementation has to pass, and return it from
`src/storage/open-storage.ts`.
