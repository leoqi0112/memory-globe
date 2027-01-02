import type { ComponentProps } from "react";
import { CHOSEN } from "./button";
import { StatusMark } from "./status-mark";

type Props = Omit<ComponentProps<"button">, "type" | "aria-pressed"> & {
  mark: "visited" | "wished" | "planned";
  isPressed: boolean;
};

/** One of a row of switches, each with the mark that it stands for in the list and on the globe. */
export function MarkButton({ mark, isPressed, className = "", children, ...button }: Props) {
  return (
    <button
      {...button}
      type="button"
      aria-pressed={isPressed}
      className={`press flex min-w-0 flex-auto items-center font-medium leading-tight ${isPressed ? CHOSEN : "[--face:transparent]"} ${className}`}
    >
      <StatusMark {...{ visited: mark === "visited", wished: mark === "wished", planned: mark === "planned" }} />
      {children}
    </button>
  );
}
