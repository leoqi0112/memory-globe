import { useEffect, useRef, useState } from "react";
import type { City } from "@/domain/city";
import { Icon } from "./icon";

/** The landmark of a city as it stands on the globe, at the right of a band. Without 3D graphics it is a skyline. */
export function Portrait({ city }: { city: City }) {
  const sheet = useRef<HTMLCanvasElement>(null);
  const [isMissing, setIsMissing] = useState(false);

  useEffect(() => {
    const canvas = sheet.current;
    if (!canvas) return;
    let observer: ResizeObserver | undefined;
    let isGone = false;
    // It needs the same models as the globe, so there is nothing more to load.
    import("../globe/portrait")
      .then(({ portray }) => {
        if (isGone) return;
        observer = new ResizeObserver(() => setIsMissing(!portray(city, canvas)));
        observer.observe(canvas);
      })
      .catch(() => setIsMissing(true));
    return () => {
      isGone = true;
      observer?.disconnect();
    };
  }, [city]);

  return isMissing ? (
    <Icon name="city" className="absolute -right-3 -bottom-6 size-36 text-(--edge) opacity-35" />
  ) : (
    <div
      aria-hidden="true"
      className="absolute right-[calc(-1*var(--aside,0rem))] bottom-0 h-full w-44 origin-bottom ease-[cubic-bezier(0.3,1.7,0.5,1)] motion-safe:transition-[translate,scale,opacity] motion-safe:duration-500 motion-safe:starting:translate-y-8 motion-safe:starting:scale-75 motion-safe:starting:opacity-0"
    >
      <canvas ref={sheet} className="size-full" />
    </div>
  );
}
