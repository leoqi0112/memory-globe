import type { ComponentProps } from "react";
import { Icon, type IconName } from "./icon";

type Props = ComponentProps<"button"> & {
  icon?: IconName;
  /** The key that someone most likely wants to press. */
  isMain?: boolean;
};

/** A key with a word on it. It is larger for a fingertip than for a mouse. */
export function Button({ icon, isMain = false, className = "", children, ...button }: Props) {
  return (
    <button
      type="button"
      {...button}
      className={`key inline-flex min-h-11 items-center justify-center gap-1.5 px-3.5 font-extrabold text-sm leading-tight lg:min-h-9 ${isMain ? "text-ink [--edge:var(--color-go-edge)] [--face:var(--color-go)]" : ""} ${className}`}
    >
      {icon && <Icon name={icon} className="size-4.5" />}
      {children}
    </button>
  );
}
