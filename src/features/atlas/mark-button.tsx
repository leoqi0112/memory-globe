import type { ComponentProps } from "react";
import { StatusMark } from "./status-mark";

type Mark = "visited" | "wished" | "planned";

const COLOURS: Record<Mark, string> = {
  visited: "aria-pressed:[--edge:var(--color-visited-edge)] aria-pressed:[--face:var(--color-visited)]",
  wished: "aria-pressed:[--edge:var(--color-wished-edge)] aria-pressed:[--face:var(--color-wished)]",
  planned: "aria-pressed:[--edge:var(--color-planned-edge)] aria-pressed:[--face:var(--color-planned)]",
};

type Props = Omit<ComponentProps<"button">, "type" | "aria-pressed"> & {
  mark: Mark;
  isPressed: boolean;
  /** The size of the token */
  size?: string;
};

/** One of a row of switches, each with the token that it stands for in the list and on the globe. */
export function MarkButton({ mark, isPressed, size = "size-6", className = "", children, ...button }: Props) {
  return (
    <button
      {...button}
      type="button"
      aria-pressed={isPressed}
      className={`key flex min-w-0 flex-auto items-center justify-center font-extrabold text-sm leading-tight aria-pressed:text-ink forced-colors:aria-pressed:border-[Highlight] ${COLOURS[mark]} ${className}`}
    >
      <StatusMark
        {...{ visited: mark === "visited", wished: mark === "wished", planned: mark === "planned" }}
        className={size}
      />
      {children}
    </button>
  );
}
