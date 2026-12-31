import type { CSSProperties, ReactNode } from "react";
import { Icon, type IconName } from "./icon";

export type BandColour = "visited" | "wished" | "planned" | "none";

/** The top of a panel, in the colour of what it is about, with a large drawing in the background. */
export function Band({ colour, icon, children }: { colour: BandColour; icon: IconName; children: ReactNode }) {
  const [face, edge] = colour === "none" ? ["line", "faint"] : [colour, `${colour}-edge`];
  return (
    <div
      style={{ "--face": `var(--color-${face})`, "--edge": `var(--color-${edge})` } as CSSProperties}
      className={`band relative overflow-hidden px-4 pt-7 pb-4 lg:px-5 lg:pt-5 ${colour === "none" ? "text-paper" : "text-ink"}`}
    >
      <Icon name={icon} className="absolute -right-3 -bottom-6 size-36 text-(--edge) opacity-35" />
      <div className="relative">{children}</div>
    </div>
  );
}
