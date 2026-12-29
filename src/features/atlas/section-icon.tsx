const ICONS = {
  /** A museum. */
  places: (
    <>
      <path d="M3.5 9.5 12 4l8.5 5.5Z" className="fill-land" />
      <path d="M6.5 12.5v4m5.5-4v4m5.5-4v4M3.5 20h17" />
    </>
  ),
  /** The moon. */
  stays: <path d="M19.8 14.6A8.2 8.2 0 1 1 10 4.2a6.6 6.6 0 0 0 9.8 10.4Z" className="fill-wished" />,
  /** A bowl with chopsticks. */
  restaurants: (
    <>
      <path d="m10.5 11.5 5.75-8.25M14 11.5l6.25-7" />
      <path d="M3.5 11.5h17a8.5 8.5 0 0 1-5 7.75v1.25h-7v-1.25a8.5 8.5 0 0 1-5-7.75Z" className="fill-notice" />
    </>
  ),
  /** An open book. */
  books: (
    <path
      d="M12 6.5C9.5 4.75 6.5 4.25 3.5 4.75v13.5c3-.5 6 0 8.5 1.75 2.5-1.75 5.5-2.25 8.5-1.75V4.75c-3-.5-6 0-8.5 1.75ZV20"
      className="fill-bright-sky"
    />
  ),
  /** A screen. */
  screen: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="3.5" className="fill-visited" />
      <path d="M10 9v6l5-3Z" className="fill-paper" />
    </>
  ),
};

/** Painted like everything else: flat colours inside a line of ink. */
export function SectionIcon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-6 shrink-0 fill-none stroke-ink"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}
