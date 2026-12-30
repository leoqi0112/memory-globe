import type { ComponentProps } from "react";
import { StatusMark } from "./status-mark";

type Props = Omit<ComponentProps<"button">, "type" | "className" | "aria-pressed"> & {
  mark: ComponentProps<typeof StatusMark>;
  isPressed: boolean;
};

/** One of a row of switches, each with the mark that it stands for in the list and on the globe. */
export function MarkButton({ mark, isPressed, children, ...button }: Props) {
  return (
    <button
      {...button}
      type="button"
      aria-pressed={isPressed}
      className="flex h-11 flex-auto cursor-pointer items-center justify-center @max-[22rem]:gap-1.5 gap-2.5 px-3 text-[0.8125rem] text-muted transition-colors hover:text-paper focus-visible:outline-2 focus-visible:outline-paper focus-visible:-outline-offset-2 aria-pressed:text-paper aria-pressed:shadow-[inset_0_-2px_0_var(--color-paper)] lg:justify-start forced-colors:aria-pressed:outline-2 forced-colors:aria-pressed:-outline-offset-2"
    >
      <StatusMark {...mark} />
      {children}
    </button>
  );
}
