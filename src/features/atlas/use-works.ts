import { useEffect, useState } from "react";
import type { Work } from "@/culture/culture-source";
import { source } from "@/culture/source";
import type { City } from "@/domain/city";

export function useWorks(city: City): Work[] | "waiting" | "failed" {
  const [answer, setAnswer] = useState<{ city: City; works: Work[] | "failed" } | null>(null);

  useEffect(() => {
    let isWanted = true;
    const keep = (works: Work[] | "failed") => isWanted && setAnswer({ city, works });
    source.worksOf(city).then(keep, (error: unknown) => {
      console.warn("The books, films and series could not be loaded.", error);
      keep("failed");
    });
    return () => {
      isWanted = false;
    };
  }, [city]);

  return answer?.city === city ? answer.works : "waiting";
}
