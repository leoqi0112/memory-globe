import type { ComponentProps } from "react";
import { Icon, type IconName } from "./icon";

/** Dark letters on white: whatever someone has chosen, or will most likely want to press. */
const WHITE = "text-ink [--edge:var(--color-paper)] [--face:var(--color-paper)]";
/** The light of the routes would hardly be seen on it, so it is darker there. */
export const CHOSEN = `${WHITE} [--color-route:#07818f] forced-colors:border-[Highlight]`;

type Props = ComponentProps<"button"> & {
  icon?: IconName;
  /** The one that someone most likely wants to press. */
  isMain?: boolean;
};

/** It is larger for a fingertip than for a mouse. */
export function Button({ icon, isMain = false, className = "", children, ...button }: Props) {
  return (
    <button
      type="button"
      {...button}
      className={`press inline-flex min-h-11 items-center justify-center gap-1.5 px-3.5 font-medium text-sm leading-tight lg:min-h-9 ${isMain ? WHITE : ""} ${className}`}
    >
      {icon && <Icon name={icon} className="size-4.5" />}
      {children}
    </button>
  );
}
