import type { ComponentProps } from "react";
import { Icon, type IconName } from "./icon";

/** A link in a text, whose line grows brighter when it is pointed at. */
export const LINK =
  "cursor-pointer rounded-sm font-medium underline decoration-faint/60 underline-offset-4 transition-colors hover:decoration-paper";

/** A link to another site. It opens beside the app, and does not tell that site where the visitor came from. */
export function OutsideLink({ children, ...link }: ComponentProps<"a">) {
  return (
    <a {...link} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

type GuideLinkProps = Omit<ComponentProps<"a">, "className"> & { icon: IconName };

/** One that leads to a guide or a map, with an arrow that says so. */
export function GuideLink({ icon, children, ...link }: GuideLinkProps) {
  return (
    <OutsideLink
      {...link}
      className="press inline-flex min-h-11 items-center justify-center gap-1.5 px-3 font-medium text-[0.8125rem] leading-tight lg:min-h-9"
    >
      <Icon name={icon} className="size-4.5 text-muted" />
      <span className="wrap-anywhere">{children}</span>
      <Icon name="out" className="size-4 text-faint" />
    </OutsideLink>
  );
}
