import { useEffect, useRef, useState } from "react";
import type { City } from "@/domain/city";
import { Icon } from "./icon";

/** The capsules of several cities side by side. Where there are too many, it says how many are missing. */
export function Capsules({ cities, most = 6 }: { cities: City[]; most?: number }) {
  const shown = cities.length > most ? cities.slice(0, most - 1) : cities;
  return (
    <span aria-hidden="true" className="-ml-1 flex items-center">
      {shown.map((city) => (
        <Capsule key={city.id} city={city} className="-mr-1 size-11" />
      ))}
      {cities.length > shown.length && (
        <span className="pl-3 text-[0.8125rem] text-faint tabular-nums">+{cities.length - shown.length}</span>
      )}
    </span>
  );
}

/**
 * The capsule of a city: a small round piece of its ground with its landmark on it. `className` says how large it is. Without
 * 3D graphics there is a skyline in its place.
 */
export function Capsule({ city, className }: { city: City; className: string }) {
  const sheet = useRef<HTMLCanvasElement>(null);
  const [isMissing, setIsMissing] = useState(false);

  useEffect(() => {
    const canvas = sheet.current;
    if (!canvas) return;
    let takeBack: (() => void) | undefined;
    let isGone = false;
    // Those further down in a list are drawn when someone scrolls to them.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        import("../globe/capsule")
          .then(({ orderCapsule }) => {
            if (!isGone) takeBack = orderCapsule(city, canvas, (isThere) => setIsMissing(!isThere));
          })
          .catch(() => setIsMissing(true));
      },
      { rootMargin: "200px" },
    );
    observer.observe(canvas);
    return () => {
      isGone = true;
      observer.disconnect();
      takeBack?.();
    };
  }, [city]);

  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center ${className}`}>
      {isMissing ? <Icon name="city" className="size-1/2 text-faint" /> : <canvas ref={sheet} className="size-full" />}
    </span>
  );
}
