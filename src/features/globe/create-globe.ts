import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { CityEntry } from "@/domain/atlas";
import type { City } from "@/domain/city";
import type { CityId } from "@/domain/ids";
import type { Trip } from "@/domain/trip";
import { earthLayer } from "./earth-layer";
import { decodeEarth, type EarthFiles, loadFinerRelief } from "./earth-maps";
import { mapStyle } from "./map-style";
import { drawPicture, PIXEL_RATIO } from "./marks";
import { advance, isMoving, land, type Plane, planesFor, visit } from "./planes";
import { routeLayer } from "./route-layer";
import { type Route, routesOf, vectorOf } from "./routes";
import { flow, INTERVAL, newSea, paceOf } from "./sea";
import {
  cameraHeight,
  type Frame,
  facesCamera,
  outlineOf,
  radiusForOutline,
  radiusForZoom,
  sameFrame,
  type Viewpoint,
  zoomForRadius,
} from "./view";

maplibregl.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString());

export type Globe = {
  /** Marks these cities. */
  setCities: (entries: CityEntry[]) => void;
  /** Draws the routes of the trips whose status is in `shown`, whether or not the cities on them are marked. */
  setTrips: (trips: Trip[], cities: City[], shown: Trip["status"][]) => void;
  /** Flies to a city, or back to the whole globe when it is null, and keeps it in the middle of the free space. */
  show: (id: CityId | null) => void;
  setFrame: (frame: Frame) => void;
  remove: () => void;
};

export type GlobeEvents = {
  onSelect: (city: City) => void;
  /** It can be seen: for the first time, or again after it was lost. */
  onReady: () => void;
  /** Something it cannot do without did not arrive. */
  onFailed: () => void;
  /** The browser has taken the graphics away. It usually gives them back after a moment. */
  onLost: () => void;
};

const START = { lng: -20, lat: 18 };
const NAMES_FONT = "1em Newsreader";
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
/** How far an arrow key turns the globe, in pixels. */
const STEPS: Record<string, [number, number]> = {
  ArrowLeft: [-100, 0],
  ArrowRight: [100, 0],
  ArrowUp: [0, -100],
  ArrowDown: [0, 100],
};

export function createGlobe(
  container: HTMLElement,
  firstFrame: Frame,
  earth: Promise<EarthFiles>,
  events: GlobeEvents,
): Globe {
  let frame = firstFrame;
  let entries: CityEntry[] = [];
  /** What the marks show at the moment. */
  let drawn = "";
  let routes: Route[] = [];
  /** One for each route. Those of the routes that are not shown wait, so that they need not draw their line again. */
  let planes: Plane[] = [];
  let shown: Trip["status"][] = [];
  /** The city that the camera shows or is flying to, and how large the globe is then. Null is the whole globe. */
  let aim: { city: City; radius: number } | null = null;
  /** Whether a person has moved the globe themselves since then. */
  let moved = false;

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
    canvasContextAttributes: { antialias: true },
    locale: { "Map.Title": "Globe. The arrow keys turn it, plus and minus zoom." },
  });
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();
  map.setTransformConstrain(limit);
  // Once more, because the map applies the limit to the zoom before it knows the latitude.
  map.jumpTo({ ...viewFrom(START.lng), padding: frame });

  function wholeRadius() {
    const free = Math.min(frame.width - frame.left - frame.right, frame.height - frame.top - frame.bottom);
    return radiusForOutline((Math.max(free, 160) * FILL) / 2, frame.height);
  }

  /** Nobody can lose the globe: seen whole is as far away as it gets. When a panel makes room, it may grow slowly. */
  function limit(center: maplibregl.LngLat, zoom: number) {
    const lat = Math.min(Math.max(center.lat, -HIGHEST_LATITUDE), HIGHEST_LATITUDE);
    const [furthest, closest] = [
      zoomForRadius(Math.min(wholeRadius(), radiusNow()), lat),
      zoomForRadius(LARGEST_RADIUS, lat),
    ];
    return { center: new maplibregl.LngLat(center.lng, lat), zoom: Math.min(Math.max(zoom, furthest), closest) };
  }

  /** The view of the aim. The whole globe has no longitude of its own, so it keeps the one it is seen from. */
  function viewFrom(lng: number) {
    const { lat } = aim?.city ?? START;
    return {
      center: [aim?.city.lng ?? lng, lat] as [number, number],
      zoom: zoomForRadius(aim?.radius ?? wholeRadius(), lat),
    };
  }

  // ---- What is on it

  async function draw() {
    const marked = entries;
    // Names are drawn once and then kept, so their letters have to be there first. The markers do not wait for them.
    const letters = marked.map(({ city }) => city.name).join("");
    if (!document.fonts.check(NAMES_FONT, letters)) put(marked, false);
    await document.fonts.load(NAMES_FONT, letters).catch(() => []);
    if (marked === entries) put(marked, true);
  }

  function put(marked: CityEntry[], named: boolean) {
    const features = marked.map(({ city, visits, wished, planned }) => ({
      type: "Feature" as const,
      properties: {
        id: city.id,
        name: named ? city.name : "",
        visited: visits.length > 0,
        wished,
        planned,
        chosen: city.id === aim?.city.id,
      },
      geometry: { type: "Point" as const, coordinates: [city.lng, city.lat] },
    }));
    const next = JSON.stringify(features);
    const source = map.getSource<maplibregl.GeoJSONSource>("cities");
    // Someone who writes a note changes their atlas with every letter, but none of this.
    if (!source || next === drawn) return;
    drawn = next;
    void source.setData({ type: "FeatureCollection", features });
  }

  /** A plane draws the line of its route the first time it flies, so it waits until the globe is there to be seen. */
  function launch() {
    if (!isReady) return;
    planes = planesFor(routes, planes, performance.now() + 500);
    map.triggerRepaint();
  }

  function movePlanes(now: number) {
    const visible = planes.filter(({ route }) => shown.includes(route.isPlanned ? "planned" : "completed"));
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
    map.addLayer(routeLayer(viewpoint, movePlanes, colour), "specks");
    drawn = "";
    void draw();
    try {
      const maps = await decodeEarth(await earth);
      if (listening.signal.aborted || map.getLayer("earth")) return;
      // The finer relief takes up more memory than a phone can spare.
      const refine = matchMedia("(width >= 64rem)").matches ? loadFinerRelief : null;
      const options = { maps, refine, viewpoint, seconds: secondsOfSea, isCalm: () => calm.matches };
      map.addLayer(earthLayer({ ...options, repaint: () => map.triggerRepaint() }), "routes");
    } catch (error) {
      console.warn("The Earth could not be loaded:", error);
      events.onFailed();
      return;
    }
    await Promise.all([isLoaded, map.once("render")]);
    isReady = true;
    launch();
    events.onReady();
  });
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
      last = now;
      turned += step;
      turning = !calm.matches && turned < 360 && slowFrames < 10 ? requestAnimationFrame(turn) : 0;
    };
    turning = requestAnimationFrame(turn);
    for (const type of ["pointerdown", "wheel", "keydown"])
      window.addEventListener(type, stopTurning, { capture: true, passive: true, signal: listening.signal });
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
    if (originalEvent) moved = true;
  });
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

  /** Takes the camera to its aim. How long that takes grows with the distance, but gently. */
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
    };
  }

  // ---- Choosing on it

  /** The nearest city within reach. MapLibre's own search leaves some out where it includes space beside the globe. */
  function cityAt(point: maplibregl.Point): City | null {
    // A name belongs to its own city, even where the dot of another one is closer.
    const [name] = map.getLayer("names") ? map.queryRenderedFeatures(point, { layers: ["names"] }) : [];
    const named = name && entries.find(({ city }) => city.id === name.properties.id);
    if (named) return named.city;
    const centre = map.getCenter();
    const radius = radiusNow();
    let nearest: City | null = null;
    let shortest = REACH;
    for (const { city } of entries) {
      if (!facesCamera(city, centre, radius, frame.height)) continue;
      const at = map.project([city.lng, city.lat]);
      const distance = at.dist(point);
      if (distance <= shortest) [nearest, shortest] = [city, distance];
    }
    return nearest;
  }

  map.on("click", ({ point }) => {
    const city = cityAt(point);
    if (city) events.onSelect(city);
    // Pressing the globe stops a flight, so that it can be caught and turned. If it was only a click, carry on.
    else if (!moved) fly();
  });
  map.on("mousemove", ({ point }) => {
    map.getCanvas().style.cursor = cityAt(point) ? "pointer" : "";
  });

  return {
    setCities(next) {
      entries = next;
      void draw();
    },
    setTrips(trips, cities, statuses) {
      routes = routesOf(trips, cities);
      shown = statuses;
      launch();
    },
    show(id) {
      const city = entries.find((entry) => entry.city.id === id)?.city ?? null;
      if (!city && !aim) return;
      stopTurning();
      // Large enough to see the region around the city, but never smaller than it already is.
      aim = city && { city, radius: Math.max(900, frame.height * 1.2, radiusNow()) };
      moved = false;
      void draw();
      const duration = fly();
      // The camera should be there when they land.
      if (city) for (const plane of planes) visit(plane, city.id, performance.now() + duration / 2);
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
      else fly();
      if (resized) map.redraw();
    },
    remove() {
      stopTurning();
      listening.abort();
      map.remove();
    },
  };
}
