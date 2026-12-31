import type { ComponentProps } from "react";
import { Icon, type IconName } from "./icon";

/** A link to another site. It opens beside the app, and does not tell that site where the visitor came from. */
export function OutsideLink({ children, ...link }: ComponentProps<"a">) {
  return (
    <a {...link} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

type GuideLinkProps = Omit<ComponentProps<"a">, "className"> & { icon: IconName };

/** One that leads to a guide or a map: a key with an arrow that says so. */
export function GuideLink({ icon, children, ...link }: GuideLinkProps) {
  return (
    <OutsideLink
      {...link}
      className="key inline-flex min-h-11 items-center justify-center gap-1.5 px-2.5 font-extrabold text-[0.8125rem] leading-tight lg:min-h-9"
    >
      <Icon name={icon} className="size-4.5" />
      <span className="wrap-anywhere">{children}</span>
      <Icon name="out" className="size-3.5 text-faint" />
    </OutsideLink>
  );
}
