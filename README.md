# Memory Globe

An atlas of where you have been and where you want to go. It keeps everything in your own browser and sends nothing away.

So far it shows twelve cities with sample travels on a globe, and flies to the one you choose. A paper plane draws the
route of each trip: a whole line for one you have made, a dashed one for one you are planning. Search and the journal are
still to come.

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

## See it on the web

Every push to `main` is checked, built and published at https://leoqi0112.github.io/memory-globe/ by
`.github/workflows/pages.yml`. Anyone can open the site, but what they record stays in their own browser. That also means
your phone and your computer each have their own atlas, and so do the app on your computer and the published site, even in
the same browser. Browsers store data per address, so other sites published from the same GitHub account can read what is
stored here.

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
| `src/data`           | The curated cities and the sample travels, which are added once to each browser.          |
| `src/storage`        | `AtlasRepository`, the one interface the app saves through, and its two engines.          |
| `src/features/atlas` | The screens and the state behind them.                                                    |
| `src/features/globe` | The globe, its routes and the sky: how they look, and where camera and planes go.         |
| `app`                | The page, its fonts, its colours and its layout.                                          |
| `scripts`            | Packs the outlines of the land and draws the clouds. Only needed to change either.        |

[MapLibre](https://maplibre.org) draws the globe, with outlines from [Natural Earth](https://www.naturalearthdata.com),
which are in the public domain. They are part of the app, so it needs neither a map service nor a key.

After changing the sample travels, clear the browser's data for the address you use to see the new ones.

To keep journals in a database instead, implement `AtlasRepository`, add it to the list in
`tests/unit/repository.test.ts`, which every implementation has to pass, and return it from
`src/storage/open-storage.ts`.
