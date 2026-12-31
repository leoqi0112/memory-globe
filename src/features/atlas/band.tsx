import type { CSSProperties, ReactNode } from "react";
import { Icon, type IconName } from "./icon";

export type BandColour = "visited" | "wished" | "planned" | "none";

type Props = {
  colour: BandColour;
  /** A large drawing in the background, or a picture of what it is about, which the text leaves room for. */
  icon?: IconName;
  picture?: ReactNode;
  children: ReactNode;
};

/** The top of a panel, in the colour of what it is about. */
export function Band({ colour, icon, picture, children }: Props) {
  const [face, edge] = colour === "none" ? ["line", "faint"] : [colour, `${colour}-edge`];
  return (
    <div
      style={{ "--face": `var(--color-${face})`, "--edge": `var(--color-${edge})` } as CSSProperties}
      className={`band relative overflow-hidden px-4 pt-7 pb-4 lg:px-5 lg:pt-5 ${colour === "none" ? "text-paper" : "text-ink"}`}
    >
      {icon && <Icon name={icon} className="absolute -right-3 -bottom-6 size-36 text-(--edge) opacity-35" />}
      {picture}
      <div className={picture ? "relative pr-[calc(8.75rem-var(--aside,0rem))]" : "relative"}>{children}</div>
    </div>
  );
}
