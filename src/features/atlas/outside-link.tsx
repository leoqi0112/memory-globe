import type { ComponentProps } from "react";

/** A link to another site. It opens beside the app, and does not tell that site where the visitor came from. */
export function OutsideLink({ children, className, ...link }: ComponentProps<"a">) {
  return (
    <a
      {...link}
      target="_blank"
      rel="noreferrer"
      className={`focus-visible:outline-2 focus-visible:outline-paper focus-visible:outline-offset-2 ${className}`}
    >
      {children}
    </a>
  );
}
