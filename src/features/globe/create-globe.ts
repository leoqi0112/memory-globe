import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { City } from "@/domain/city";
import type { CityId, TripId } from "@/domain/ids";
import type { Trip } from "@/domain/trip";
import { type EarthLayer, earthLayer } from "./earth-layer";
import { decode, type EarthFiles, loadTiles } from "./earth-map";
import { grow, newGrowth, nudge, plant, type Shown } from "./growth";
import { landmarkLayer } from "./landmark-layer";
import { modelFor } from "./landmarks";
import { mapStyle } from "./map-style";
import { drawPicture, PIXEL_RATIO, type Token, tokenOf } from "./marks";
import {
  FONT,
  type Label,
  LETTERS,
  SECOND_LINE,
  sidesAtRest,
  sidesInPassing,
  sidesInSight,
  squaresUnder,
} from "./names";
import { advance, isMoving, land, type Plane, planesFor, sightOf, takeOff, visit } from "./planes";
import { riverLayer } from "./river-layer";
import { routeLayer } from "./route-layer";
import { besidePlane, type Leg, type Route, routesOf } from "./routes";
import { sceneryLayer } from "./scenery-layer";
import { flow, INTERVAL, newSea, paceOf } from "./sea";
import { dot, middleOf, type Place, SIGHT, vectorOf } from "./sphere";
import { boxesOf, clearingOf, lowered, standAt, standsFor, type Wanted } from "./stands";
import {
  cameraHeight,
  distanceTo,
  type Frame,
  facesCamera,
  locate,
  outlineOf,
  radiusForOutline,
  radiusForZoom,
  radiusToFit,
  sameFrame,
  type Viewpoint,
  zoomForRadius,
} from "./view";

maplibregl.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString());

/** How a city appears on the globe. */
export type Mark = {
  city: City;
  visited: boolean;
  wished: boolean;
  planned: boolean;
  /** Which stops of the chosen trip it is, such as "1, 4". They stand before its name. */
  numbers?: string;
  /** When someone will be there, such as "Days 1–3". That stands below its name. */
  days?: string;
  /** Only a small token, without its name. */
  isSmall?: boolean;
};

/** What the camera shows, in the middle of the free space. */
export type Aim =
  /** A city from close by. */
  | { city: City }
  /** All of these cities, from no closer than that allows, while the planes of these trips draw their lines. */
  | { cities: City[]; trips: TripId[]; isFar: boolean }
  /** The whole globe, turned only as far as it takes to see this city. */
  | { inSight: City }
  /** The whole globe, from where it is seen already. */
  | null;

/** Where there is no room for all names, those of the lowest rank stay. The chosen city comes first. */
const rankOf = ({ numbers, visited, wished, planned }: Mark) => (numbers ? 1 : visited ? 2 : wished || planned ? 3 : 4);

export type Globe = {
  setMarks: (marks: Mark[]) => void;
  /** Draws the routes of those trips that are in `shown`, whether or not the cities on them are marked. */
  setTrips: (trips: Trip[], cities: City[], shown: TripId[]) => void;
  /** Flies there, and stays with it when the free space changes, until someone moves the globe themselves. */
  show: (aim: Aim) => void;
  setFrame: (frame: Frame) => void;
  remove: () => void;
};

export type GlobeEvents = {
  onSelect: (city: City) => void;
  onSelectTrip: (trip: TripId) => void;
  /** It can be seen: for the first time, or again after it was lost. */
  onReady: () => void;
  /** Something it cannot do without did not arrive. */
  onFailed: () => void;
  /** The browser has taken the graphics away. It usually gives them back after a moment. */
  onLost: () => void;
};

const START = { lng: -20, lat: 18 };
const NAMES_FONT = `${LETTERS}px ${FONT.map((name) => `"${name}"`).join(", ")}`;
const DEGREES_PER_SECOND = 2;
/** How much of the free space the whole globe takes up. */
const FILL = 0.9;
/** Closer than this, the Earth looks blurred. The globe's radius in pixels. */
const LARGEST_RADIUS = 3000;
/** Where the map data ends. Beyond it lie only the poles. */
const HIGHEST_LATITUDE = 85;
/** From one point to the one opposite, in metres. */
const HALF_WAY_ROUND = 20_015_000;
/** How far from a marker a click still counts, in pixels. Large enough for a fingertip. */
const REACH = 22;
/** The same for the line of a trip, which can lie close to others. */
const LINE_REACH = 12;
/** As close to a marker as this, it is meant, and not a landmark behind it. */
const TOUCH = 13;
/** How large the landmarks of earlier years are, while the timeline shows a later one. */
const SMALL = 0.62;
/** How much room there is around the cities of a trip, in pixels. A name needs more beside its token than above it. */
const MARGIN = { x: 80, y: 44 };
/** How many times as large as when it is seen whole the globe can be while the years go by. */
const LARGEST_WHILE_FAR = 1.5;
/** How far an arrow key turns the globe, in pixels. */
const STEPS: Record<string, [number, number]> = {
  ArrowLeft: [-100, 0],
  ArrowRight: [100, 0],
  ArrowUp: [0, -100],
  ArrowDown: [0, 100],
};

/** Without it, the processor draws everything. Then the globe moves twice as smoothly if its edges are not smooth. */
function hasGraphicsHardware() {
  const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  if (!gl) return false;
  // Not every browser says so by itself. Some keep the name to themselves until they are asked for it in this way.
  const name = gl.getParameter(gl.RENDERER);
  const info = name === "WebKit WebGL" ? gl.getExtension("WEBGL_debug_renderer_info") : null;
  const fullName = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : name);
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(fullName);
}

export function createGlobe(
  container: HTMLElement,
  firstFrame: Frame,
  earth: Promise<EarthFiles>,
  events: GlobeEvents,
): Globe {
  let frame = firstFrame;
  let marks: Mark[] = [];
  /** What the marks show at the moment. */
  let drawn = "";
  let routes: Route[] = [];
  /** Which places the routes join, and which of them are shown. */
  let laid = { text: "", cities: [] as City[] };
  /** One for each route. Those of the routes that are not shown wait, so that they need not draw their line again. */
  let planes: Plane[] = [];
  let shown: TripId[] = [];
  /** The place that the camera shows or is flying to. Without one, it stays where it is. */
  let middle: Place | null = null;
  /** How large the globe is then. */
  let radiusThere = wholeRadius;
  /** The city that has a ring around it. */
  let chosen: CityId | null = null;
  /** Whether a person has moved the globe themselves since then. */
  let moved = false;
  /** The plane that the camera goes along with. */
  let followed: Plane | null = null;
  /** Whether a finger or a mouse button is down on the globe. */
  let isHeld = false;
  /** Whether a person is moving the globe right now. */
  let isTurned = false;

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const listening = new AbortController();
  const theme = getComputedStyle(container);
  const colour = (name: string) => theme.getPropertyValue(`--color-${name}`).trim();
  const map = new maplibregl.Map({
    container,
    style: mapStyle(colour),
    ...viewFrom(START.lng),
    // North stays up and the globe upright.
    dragRotate: false,
    touchPitch: false,
    boxZoom: false,
    // A double click on a city would otherwise interrupt the flight there.
    doubleClickZoom: false,
    clickTolerance: 6,
    trackResize: false,
    // Names follow at once. Fading, they would drift across the globe for a while after their city has gone behind it.
    fadeDuration: 0,
    attributionControl: false,
    // Sharp on the largest screens too. By default it draws no more than 4096 pixels across.
    maxCanvasSize: [8192, 8192],
    canvasContextAttributes: { antialias: hasGraphicsHardware() },
    locale: { "Map.Title": "Globe. The arrow keys turn it, plus and minus zoom." },
  });
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();
  map.setTransformConstrain(limit);
  // Once more, because the map applies the limit to the zoom before it knows the latitude.
  map.jumpTo({ ...viewFrom(START.lng), padding: frame });

  /** The nearest place above which the camera can be. */
  function onMap({ lng, lat }: Place): Place {
    return { lng, lat: Math.min(Math.max(lat, -HIGHEST_LATITUDE), HIGHEST_LATITUDE) };
  }

  function wholeRadius() {
    const free = Math.min(frame.width - frame.left - frame.right, room());
    return radiusForOutline((Math.max(free, 160) * FILL) / 2, frame.height);
  }

  /** Nobody can lose the globe: seen whole is as far away as it gets. When a panel makes room, it may grow slowly. */
  function limit(center: maplibregl.LngLat, zoom: number) {
    const { lat } = onMap(center);
    const [furthest, closest] = [
      zoomForRadius(Math.min(wholeRadius(), radiusNow()), lat),
      zoomForRadius(LARGEST_RADIUS, lat),
    ];
    return { center: new maplibregl.LngLat(center.lng, lat), zoom: Math.min(Math.max(zoom, furthest), closest) };
  }

  /** Where the camera belongs. The whole globe has no longitude of its own, so it keeps the one it is seen from. */
  function centreFrom(lng: number): Place {
    if (!middle) return { lng, lat: START.lat };
    if (!chosen) return middle;
    // A little further north, if the landmark of the chosen city needs more room above it.
    const size = radiusThere();
    return onMap({ lng: middle.lng, lat: middle.lat + ((lowered(size, room()) / size) * 180) / Math.PI });
  }

  /** How high the free space is. */
  function room() {
    return frame.height - frame.top - frame.bottom;
  }

  /** The view of what is to be seen. */
  function viewFrom(lng: number) {
    const centre = centreFrom(lng);
    return {
      center: [centre.lng, centre.lat] as [number, number],
      zoom: zoomForRadius(radiusThere(), centre.lat),
    };
  }

  /** What the camera sees from above a place, with a globe of this size in the middle of the free space. */
  function viewAt(centre: Place, size: number): Viewpoint {
    const { width, height, top, right, bottom, left } = frame;
    return {
      ...{ x: (left + width - right) / 2, y: (top + height - bottom) / 2, size },
      radius: outlineOf(size, height),
      camera: vectorOf(centre),
      height: cameraHeight(size, height),
      room: room(),
    };
  }

  /** Where the camera has to be to show this, and how large the globe is then. */
  function viewOf(aim: Exclude<Aim, null>): { middle: Place; radius: () => number; isTooFar?: boolean } {
    const { lng, lat } = map.getCenter();
    if ("inSight" in aim) {
      const isThere = dot(vectorOf({ lng, lat }), vectorOf(aim.inSight)) > Math.cos(SIGHT);
      return { middle: isThere ? { lng, lat } : aim.inSight, radius: wholeRadius };
    }
    if ("city" in aim) {
      // Never smaller than it already is.
      const radius = Math.max(radiusNearby(), radiusNow());
      return { middle: aim.city, radius: () => radius };
    }
    const { middle: between, reach } = middleOf(aim.cities);
    // It can lie close to a pole.
    const middle = onMap(between);
    if (reach > SIGHT) return { middle, radius: wholeRadius, isTooFar: true };
    return { middle, radius: () => radiusFor(aim.cities, middle, aim.isFar) };
  }

  /** Large enough to see the region around a city. */
  const radiusNearby = () => Math.max(900, frame.height * 1.2);

  /** Large enough to see all of these cities at once, but never smaller than the whole globe. */
  function radiusFor(cities: City[], from: Place, isFar: boolean) {
    const half = (free: number, taken: number) => Math.max(free / 2 - taken, free / 4);
    const space = { x: half(frame.width - frame.left - frame.right, MARGIN.x), y: half(room(), MARGIN.y) };
    const largest = isFar ? LARGEST_WHILE_FAR * wholeRadius() : radiusNearby();
    return Math.max(wholeRadius(), Math.min(radiusToFit(cities, from, space, frame.height), largest));
  }

  // ---- What is on it

  async function draw() {
    const marked = marks;
    // Names are drawn once and then kept, so their letters have to be there first. The markers do not wait for them.
    const letters = `0123456789, ${marked.map(({ city, days = "" }) => city.name + days).join("")}`;
    if (!document.fonts.check(NAMES_FONT, letters)) put(marked, false);
    await document.fonts.load(NAMES_FONT, letters).catch(() => []);
    if (marked === marks) put(marked, true);
  }

  const ruler = document.createElement("canvas").getContext("2d");

  function lengthOf(name: string): number {
    if (!ruler) return 0;
    ruler.font = NAMES_FONT;
    // MapLibre puts the letters one after another without it.
    ruler.fontKerning = "none";
    return ruler.measureText(name).width;
  }

  function put(marked: Mark[], named: boolean) {
    const legs = routes.filter(({ trip }) => shown.includes(trip)).flatMap((route) => route.legs);
    // The view in which the camera stays, or will once it is there. While it turns or goes along with a plane, there is none.
    const goal = () => (turning || followed ? null : viewAt(centreFrom(map.getCenter().lng), radiusThere()));
    const rest = moved ? viewpoint() : goal();
    const wanted = wantedOf(marked);
    if (isReady) plant(growth, wanted, performance.now());
    const landmarks = rest ? standsFor(wanted, rest).flatMap(boxesOf) : [];
    const labels = marked
      .map((mark) => {
        const hasName = named && !mark.isSmall;
        const name = hasName ? [mark.numbers, mark.city.name].filter(Boolean).join(" ") : "";
        const below = (hasName && mark.days) || "";
        const length = Math.max(lengthOf(name), SECOND_LINE * lengthOf(below));
        const isChosen = mark.city.id === chosen;
        return { ...mark, name, below, length, isDouble: below !== "", isChosen, rank: isChosen ? 0 : rankOf(mark) };
      })
      .toSorted((a, b) => a.rank - b.rank);
    const sides = rest && sidesAtRest(labels, squaresUnder(legs, rest, frame), rest, frame, landmarks);
    /** For a city that comes by. Only the lines that lead to the city itself are sure to be in the same place then. */
    const inPassing = (label: Label) => {
      const view = viewAt(label.city, wholeRadius());
      const own = legs.filter(({ from, to }) => [from, to].includes(label.city.id));
      return sidesInSight(sidesInPassing(label, squaresUnder(own, view, frame), view), label, viewpoint(), frame);
    };
    const features = labels.map((label) => {
      const { city, name, below, rank, isChosen, isSmall } = label;
      const token: Token = isSmall ? "past" : tokenOf(label);
      const at = sides?.get(city.id);
      const passing = sides ? "" : inPassing(label);
      // One that a window covers in part is left out, but it is there as soon as someone moves the globe.
      const isWhole = sides ? at?.isWhole !== false || isTurned : passing !== "";
      return {
        type: "Feature" as const,
        properties: {
          ...{ id: city.id, token, rank, chosen: isChosen },
          name: isWhole ? name : "",
          below: isWhole && below ? `\n${below}` : "",
          sides: at?.side ?? (passing || "right"),
        },
        geometry: { type: "Point" as const, coordinates: [city.lng, city.lat] },
      };
    });
    const next = JSON.stringify(features);
    const source = map.getSource<maplibregl.GeoJSONSource>("cities");
    // Someone who writes a note changes their atlas with every letter, but none of this.
    if (!source || next === drawn) return;
    drawn = next;
    void source.setData({ type: "FeatureCollection", features });
  }

  // ---- The landmarks

  const growth = newGrowth();
  /** Those in the last picture. */
  let landmarks: Shown[] = [];

  const wantedOf = (marked: Mark[]): Wanted[] =>
    marked.map((mark) => {
      const isChosen = mark.city.id === chosen;
      return {
        ...{ city: mark.city, share: mark.isSmall && !isChosen ? SMALL : 1 },
        ...{ chosen: isChosen ? 1 : 0, rank: isChosen ? 0 : rankOf(mark) },
      };
    });

  /** Moves the landmarks on for the next picture, and says where nothing else can stand in it. */
  function raise(view: Viewpoint) {
    landmarks = grow(growth, view, performance.now(), !calm.matches);
    if (growth.isMoving) {
      map.triggerRepaint();
      stir();
    }
    return landmarks.map((landmark) => clearingOf(landmark, view));
  }

  // ---- What moves

  /** A plane draws the line of its route the first time it flies, so it waits until the globe is there to be seen. */
  function launch() {
    if (!isReady) return;
    planes = planesFor(routes, planes, performance.now() + 500);
    map.triggerRepaint();
  }

  const isShown = ({ route }: Plane) => shown.includes(route.trip);

  function movePlanes(now: number) {
    const visible = planes.filter(isShown);
    for (const plane of visible) calm.matches ? land(plane) : advance(plane, now, turning !== 0);
    if (visible.some((plane) => isMoving(plane, now))) {
      map.triggerRepaint();
      stir();
    }
    return visible;
  }

  const sea = newSea();
  let nextPicture = 0;

  /** The sea moves for as long as someone is there or something else moves, and calms down soon after. */
  function stir() {
    const isStill = paceOf(sea, performance.now()) === 0;
    sea.stirred = performance.now();
    if (isStill && !calm.matches) map.triggerRepaint();
  }
  map.on("move", stir);
  for (const type of ["pointermove", "pointerdown", "wheel", "keydown"])
    window.addEventListener(type, stir, { capture: true, passive: true, signal: listening.signal });

  /** How long the sea has been moving when this picture is drawn. */
  function secondsOfSea() {
    const now = performance.now();
    if (!calm.matches) flow(sea, now);
    clearTimeout(nextPicture);
    if (!calm.matches && paceOf(sea, now) > 0)
      nextPicture = window.setTimeout(() => !listening.signal.aborted && map.triggerRepaint(), INTERVAL);
    return sea.age / 1000;
  }

  let isReady = false;
  const isLoaded = map.once("load");
  // This happens again when the browser gives the graphics back, and by then it has forgotten the layers.
  map.on("style.load", async () => {
    map.addLayer(routeLayer(viewpoint, movePlanes, colour), "chosen");
    drawn = "";
    void draw();
    try {
      const files = await earth;
      const [coast, ground] = await Promise.all([decode(files.coast), decode(files.ground)]);
      if (listening.signal.aborted || map.getLayer("earth")) return;
      const layer = earthLayer({ coast, ground, viewpoint, seconds: secondsOfSea });
      map.addLayer(layer, "routes");
      map.addLayer(riverLayer(viewpoint), "routes");
      map.addLayer(sceneryLayer({ viewpoint, seconds: () => sea.age / 1000, clearings: raise }), "routes");
      map.addLayer(landmarkLayer({ shown: () => landmarks, modelFor, repaint: () => map.triggerRepaint() }), "routes");
      void isLoaded.then(() => refine(layer));
    } catch (error) {
      console.warn("The Earth could not be loaded:", error);
      events.onFailed();
      return;
    }
    await Promise.all([isLoaded, map.once("render")]);
    isReady = true;
    plant(growth, wantedOf(marks), performance.now());
    launch();
    events.onReady();
  });
  /** The coasts from close by come later, one square for each picture, so that the globe never stops while it turns. */
  let tiles: Promise<Blob[]> | null = null;
  async function refine(layer: EarthLayer) {
    if (map.getCanvas().getContext("webgl2")?.getParameter(WebGL2RenderingContext.MAX_TEXTURE_SIZE) < 8192) return;
    const next = () => {
      map.triggerRepaint();
      return map.once("render");
    };
    try {
      tiles ??= loadTiles();
      for (const file of await tiles) {
        const tile = await decode(file);
        if (listening.signal.aborted || map.getLayer("earth") === undefined) return;
        layer.add(tile);
        await next();
      }
      while (!listening.signal.aborted && layer.isBusy()) await next();
    } catch (error) {
      tiles = null;
      console.warn("The coasts could not be loaded in detail:", error);
    }
  }
  map.setMissingStyleImageResolver((id) => {
    const picture = drawPicture(id, colour);
    if (picture) map.addImage(id, picture, { pixelRatio: PIXEL_RATIO });
  });
  map.on("error", ({ error }) => {
    console.warn("The globe reported a problem:", error);
    if (!isReady) events.onFailed();
  });
  map.on("webglcontextlost", events.onLost);

  // ---- Moving it

  /** How often the names are looked at again while the globe turns by itself, in milliseconds. */
  const OFTEN = 250;
  let looked = 0;
  /** None of them may run into the edge of the free space, as they would beside the globe on a phone. */
  function lookAgain(now: number) {
    if (now - looked < OFTEN) return;
    looked = now;
    void draw();
  }

  let turning = 0;
  function stopTurning() {
    cancelAnimationFrame(turning);
    turning = 0;
  }

  // Until someone does something, the globe turns once around, unless this computer can hardly keep up with it.
  if (!calm.matches) {
    let last = performance.now();
    let turned = 0;
    let slowFrames = 0;
    const turn = (now: number) => {
      const step = (DEGREES_PER_SECOND * Math.min(now - last, 100)) / 1000;
      slowFrames = now - last > 90 ? slowFrames + 1 : 0;
      map.jumpTo({ ...viewFrom(map.getCenter().lng - step), padding: frame });
      lookAgain(now);
      last = now;
      turned += step;
      if (!calm.matches && turned < 360 && slowFrames < 10) turning = requestAnimationFrame(turn);
      else {
        stopTurning();
        void draw();
      }
    };
    turning = requestAnimationFrame(turn);
    const options = { capture: true, passive: true, signal: listening.signal };
    for (const type of ["pointerdown", "wheel", "keydown"]) window.addEventListener(type, stopTurning, options);
    // From then on, the names can go where there is room for them. But whoever presses one has to find it where it was.
    for (const type of ["click", "pointercancel", "wheel", "keydown"])
      window.addEventListener(type, () => void draw(), { ...options, once: true });
  }

  /** A window can move to a sharper screen without changing its size. */
  function watchSharpness() {
    const screen = matchMedia(`(resolution: ${devicePixelRatio}dppx)`);
    const adapt = () => {
      map.resize();
      map.redraw();
      watchSharpness();
    };
    screen.addEventListener("change", adapt, { once: true, signal: listening.signal });
  }
  watchSharpness();

  map.on("movestart", ({ originalEvent }) => {
    if (!originalEvent) return;
    moved = true;
    isTurned = true;
    void draw();
  });
  // From there, the lines lead away from the cities in other directions, and the names have to make room for them.
  map.on("moveend", () => {
    isTurned = false;
    if (moved) void draw();
  });
  container.addEventListener("pointerdown", () => {
    isHeld = true;
  });
  for (const type of ["pointerup", "pointercancel"])
    window.addEventListener(
      type,
      () => {
        isHeld = false;
      },
      { capture: true, signal: listening.signal },
    );
  // The first step of a mouse wheel moves the globe without naming its event.
  map.on("wheel", () => {
    moved = true;
  });

  // MapLibre's own arrow keys keep its zoom instead of the globe's size, so the globe would grow towards the poles.
  container.addEventListener(
    "keydown",
    (event) => {
      const step = STEPS[event.key];
      if (!step || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      event.stopPropagation();
      map.panBy(step, { duration: 300, easing: (t) => t * (2 - t) }, { originalEvent: event });
    },
    { capture: true, signal: listening.signal },
  );

  // Two fingers on the list can magnify the whole page. Then two fingers on the globe have to be able to undo it.
  const looking = window.visualViewport;
  looking?.addEventListener(
    "resize",
    () => {
      for (const zooming of [map.touchZoomRotate, map.scrollZoom])
        looking.scale > 1.01 ? zooming.disable() : zooming.enable();
    },
    { signal: listening.signal },
  );

  /**
   * Goes along with this plane for as long as it flies. That is how to see a trip that leads so far around the globe that
   * no side of it shows the whole route.
   */
  function follow(plane: Plane) {
    const step = () => {
      // It is over when someone turns the globe themselves, or when the trip has changed and has another plane.
      if (followed !== plane || moved || listening.signal.aborted) return;
      if (plane.isFlying && planes.includes(plane)) {
        // Every jump would take the globe out of the hand that is about to turn it.
        if (!isHeld) goAlong(plane);
        lookAgain(performance.now());
        requestAnimationFrame(step);
      } else {
        followed = null;
        // From here on, the names can keep clear of the lines as they are seen now.
        void draw();
      }
    };
    requestAnimationFrame(step);
  }

  /** False while the plane still waits for the camera to arrive, and once it has come to rest. */
  function goAlong(plane: Plane): boolean {
    const sight = plane.isFlying ? sightOf(plane, performance.now()) : null;
    if (!sight) return false;
    middle = besidePlane(plane.route.legs[sight.leg] as Leg, sight.along);
    map.jumpTo({ ...viewFrom(middle.lng), padding: frame });
    return true;
  }

  /** Takes the camera to what it is to show. How long that takes grows with the distance, but gently. */
  function fly() {
    const view = viewFrom(map.getCenter().lng);
    const halfway = map.getCenter().distanceTo(maplibregl.LngLat.convert(view.center)) / HALF_WAY_ROUND;
    const duration = 800 + 2000 * Math.sqrt(halfway);
    map.flyTo({ ...view, padding: frame, duration });
    return duration;
  }

  function radiusNow() {
    return radiusForZoom(map.getZoom(), map.getCenter().lat);
  }

  function viewpoint(): Viewpoint {
    const { x, y } = map.project(map.getCenter());
    const size = radiusNow();
    return {
      ...{ x, y, size },
      radius: outlineOf(size, frame.height),
      camera: vectorOf(map.getCenter()),
      height: cameraHeight(size, frame.height),
      room: room(),
    };
  }

  /** Whether a city can be seen well from where the camera is now. */
  function isInSight(city: City) {
    const place = vectorOf(city);
    const at = locate(place, viewpoint());
    if (!at || dot(place, vectorOf(map.getCenter())) < Math.cos(SIGHT)) return false;
    const [right, bottom] = [frame.width - frame.right, frame.height - frame.bottom];
    return at.x > frame.left && at.x < right && at.y > frame.top && at.y < bottom;
  }

  // ---- Choosing on it

  /**
   * The city whose name, marker or landmark is here, or the nearest one within reach. MapLibre's own search leaves some
   * out where it includes space beside the globe.
   */
  function cityAt(point: maplibregl.Point): City | null {
    const cityOf = (id: CityId) => marks.find(({ city }) => city.id === id)?.city;
    // A name belongs to its own city, even where the dot of another one is closer.
    const [name] = map.getLayer("names") ? map.queryRenderedFeatures(point, { layers: ["names"] }) : [];
    const named = name && cityOf(name.properties.id);
    if (named) return named;
    const centre = map.getCenter();
    const radius = radiusNow();
    let nearest: City | null = null;
    let shortest = REACH;
    for (const { city } of marks) {
      if (!facesCamera(city, centre, radius, frame.height)) continue;
      const at = map.project([city.lng, city.lat]);
      const distance = at.dist(point);
      if (distance <= shortest) [nearest, shortest] = [city, distance];
    }
    const landmark = shortest > TOUCH && standAt(landmarks, point);
    return (landmark && cityOf(landmark.id)) || nearest;
  }

  /** The trip whose line is the nearest within reach. */
  function tripAt(point: maplibregl.Point): TripId | null {
    const view = viewpoint();
    let nearest: TripId | null = null;
    let shortest = LINE_REACH;
    for (const { route } of planes.filter(isShown))
      for (const leg of route.legs) {
        const distance = distanceTo(leg, point, view);
        if (distance <= shortest) [nearest, shortest] = [route.trip, distance];
      }
    return nearest;
  }

  map.on("click", ({ point }) => {
    const city = cityAt(point);
    const trip = city ? null : tripAt(point);
    if (city) events.onSelect(city);
    else if (trip) events.onSelectTrip(trip);
    // Pressing the globe stops a flight, so that it can be caught and turned. If it was only a click, carry on.
    else if (!moved) fly();
  });
  let pointed: CityId | undefined;
  map.on("mousemove", ({ point }) => {
    const city = cityAt(point);
    map.getCanvas().style.cursor = city || tripAt(point) ? "pointer" : "";
    if (city && city.id !== pointed && !isHeld && !calm.matches) {
      nudge(growth, city.id);
      map.triggerRepaint();
    }
    pointed = city?.id;
  });

  return {
    setMarks(next) {
      marks = next;
      void draw();
    },
    setTrips(trips, cities, visible) {
      const where = trips.map(({ id, status, stops }) => [id, status, ...stops.map(({ cityId }) => cityId)]);
      const text = JSON.stringify([where, visible]);
      // Someone who writes about a trip changes it with every letter, but none of this.
      if (text === laid.text && cities === laid.cities) return;
      laid = { text, cities };
      routes = routesOf(trips, cities);
      shown = visible;
      launch();
      // Their names keep clear of the lines.
      void draw();
    },
    show(aim) {
      // At first there is nothing in particular to be seen, and the globe goes on turning.
      if (!aim && !middle) return;
      stopTurning();
      followed = null;
      if (aim && "inSight" in aim && moved && isInSight(aim.inSight)) {
        // Someone has turned the globe to where they look for cities, so it stays there.
        chosen = null;
        void draw();
        return;
      }
      moved = false;
      const drawing = planes.filter(({ route }) => aim && "trips" in aim && aim.trips.includes(route.trip));
      const [first] = drawing;
      const view = aim ? viewOf(aim) : { middle: null, radius: wholeRadius };
      const leader = "isTooFar" in view && view.isTooFar && !calm.matches ? first : undefined;
      followed = leader ?? null;
      [middle, radiusThere] = leader
        ? [besidePlane(leader.route.legs[0] as Leg, 0), wholeRadius]
        : [view.middle, view.radius];
      chosen = aim && "city" in aim ? aim.city.id : null;
      void draw();
      const duration = fly();
      // The camera should be there when they land. If it goes along with one, it has to be there when that takes off.
      const now = performance.now();
      if (aim && "city" in aim) for (const plane of planes) visit(plane, aim.city.id, now + duration / 2);
      for (const plane of drawing) takeOff(plane, now + (leader ? duration : duration / 2));
      if (leader) follow(leader);
    },
    setFrame(next) {
      if (sameFrame(frame, next)) return;
      const resized = frame.width !== next.width || frame.height !== next.height;
      const share = radiusNow() / wholeRadius();
      frame = next;
      if (resized) map.resize();
      // When only the free space changes, a panel has opened or closed, and the globe glides over.
      if (moved) {
        const zoom = zoomForRadius(share * wholeRadius(), map.getCenter().lat);
        map.easeTo({ zoom, padding: frame, duration: resized ? 0 : 500 });
      } else if (turning || (resized && !map.isMoving()))
        map.jumpTo({ ...viewFrom(map.getCenter().lng), padding: frame });
      else if (!followed || !goAlong(followed)) fly();
      if (resized) map.redraw();
      void draw();
    },
    remove() {
      stopTurning();
      listening.abort();
      map.remove();
    },
  };
}
