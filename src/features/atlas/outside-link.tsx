import type { ComponentProps, ReactNode } from "react";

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

/** One that leads to a guide or a map, with an arrow that says so. */
export function GuideLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <OutsideLink
      href={href}
      className="flex min-h-11 items-center gap-2 text-[0.8125rem] text-muted transition-colors hover:text-paper lg:min-h-9"
    >
      {children}
      <svg viewBox="0 0 12 12" className="size-2.5 fill-none stroke-current" strokeWidth="1.25" aria-hidden="true">
        <path d="m1.5 10.5 9-9M3.5 1.5h7v7" />
      </svg>
    </OutsideLink>
  );
}
