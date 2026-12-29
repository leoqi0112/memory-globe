"use client";

import { useEffect, useRef, useState } from "react";
import type { CityEntry } from "@/domain/atlas";
import type { City } from "@/domain/city";
import type { Trip } from "@/domain/trip";
import type { Globe as Handle } from "./create-globe";
import { Sky } from "./sky";
import type { Frame } from "./view";

type Props = {
  /** The cities to mark. The selected one has to be among them. */
  entries: CityEntry[];
  trips: Trip[];
  /** All cities that a trip can lead to. */
  cities: City[];
  /** Which trips to show. */
  shown: Trip["status"][];
  selection: { city: City } | null;
  onSelect: (city: City) => void;
};

export function Globe({ entries, trips, cities, shown, selection, onSelect }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const sky = useRef<HTMLDivElement>(null);
  const space = useRef<HTMLDivElement>(null);
  const [globe, setGlobe] = useState<Handle | null>(null);
  const [state, setState] = useState<keyof typeof NOTES>("loading");

  useEffect(() => {
    let created: Handle | undefined;
    let gone = false;
    import("./create-globe")
      .then(({ createGlobe }) => {
        if (gone || !host.current || !sky.current || !space.current) return;
        created = createGlobe(host.current, sky.current, frameOf(host.current, space.current), {
          onSelect,
          onReady: () => setState("ready"),
          onFailed: () => setState("failed"),
          onLost: () => setState("lost"),
          onRestored: () => setState("ready"),
        });
        setGlobe(created);
      })
      .catch((error: unknown) => {
        console.warn("The globe could not start:", error);
        if (!gone) setState(document.createElement("canvas").getContext("webgl2") ? "failed" : "unsupported");
      });
    return () => {
      gone = true;
      created?.remove();
      setGlobe(null);
    };
  }, [onSelect]);

  useEffect(() => {
    if (!globe || !host.current || !space.current) return;
    const [outer, inner] = [host.current, space.current];
    const observer = new ResizeObserver(() => globe.setFrame(frameOf(outer, inner)));
    observer.observe(outer);
    observer.observe(inner);
    return () => observer.disconnect();
  }, [globe]);

  useEffect(() => globe?.setCities(entries), [globe, entries]);
  useEffect(() => globe?.setTrips(trips, cities, shown), [globe, trips, cities, shown]);

  useEffect(() => {
    if (!globe || !host.current || !space.current) return;
    globe.show(selection?.city.id ?? null);
    // The panel that opens or closes with a choice has already changed the free space.
    globe.setFrame(frameOf(host.current, space.current));
  }, [globe, selection]);

  return (
    <>
      <Sky ref={sky} />
      <div
        data-state={state}
        // It fades in, but goes at once: a canvas that has lost its graphics turns white.
        className="invisible absolute inset-0 -z-20 opacity-0 forced-color-adjust-none data-[state=ready]:visible data-[state=ready]:opacity-100 motion-safe:data-[state=ready]:transition-opacity motion-safe:data-[state=ready]:duration-1000"
      >
        {/* MapLibre's own styles set this element's position, so it cannot be the one that fills the window. */}
        <div ref={host} className="size-full" />
      </div>
      <div ref={space} className="globe-space pointer-events-none grid place-items-center p-8 [grid-area:space]">
        {NOTES[state] && (
          <p
            role="alert"
            className="pointer-events-auto max-w-xs text-pretty rounded-2xl border-2 border-ink bg-paper px-5 py-4 text-center text-sm leading-relaxed"
          >
            {NOTES[state]}
          </p>
        )}
      </div>
    </>
  );
}

const NOTES = {
  loading: null,
  ready: null,
  lost: "Your browser has paused the globe. It should be back in a moment. If not, reload the page.",
  failed: "The globe could not be loaded. Reload the page to try again. The list works without it.",
  unsupported:
    "This browser cannot draw the globe, because its 3D graphics (WebGL 2) are missing or switched off. The list works without it.",
};

function frameOf(host: HTMLElement, space: HTMLElement): Frame {
  const [outer, inner] = [host.getBoundingClientRect(), space.getBoundingClientRect()];
  const gap = (distance: number) => Math.max(0, Math.round(distance));
  return {
    width: outer.width,
    height: outer.height,
    top: gap(inner.top - outer.top),
    right: gap(outer.right - inner.right),
    bottom: gap(outer.bottom - inner.bottom),
    left: gap(inner.left - outer.left),
  };
}
