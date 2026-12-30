import type { ComponentProps } from "react";

/** A button that looks like the links beside it. */
export function TextButton({ className = "", ...button }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      {...button}
      className={`min-h-11 cursor-pointer text-[0.8125rem] text-muted transition-colors hover:text-paper focus-visible:outline-2 focus-visible:outline-paper focus-visible:outline-offset-2 lg:min-h-9 ${className}`}
    />
  );
}
