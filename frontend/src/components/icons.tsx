import type { SVGProps } from "react";

/**
 * One drawn set, one stroke weight. Never a unicode glyph standing in for an icon.
 * Decorative by default; pass a title through aria-label on the parent control.
 */
function Glyph({ children, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export function SearchIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Glyph {...props}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2" />
    </Glyph>
  );
}

export function PlusIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Glyph {...props}>
      <path d="M12 5.5v13M5.5 12h13" />
    </Glyph>
  );
}

export function TripsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Glyph {...props}>
      <rect x="3.5" y="5.5" width="17" height="15" rx="2.5" />
      <path d="M8 3.5v4M16 3.5v4M3.5 10.5h17" />
    </Glyph>
  );
}

export function PersonIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Glyph {...props}>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </Glyph>
  );
}

/** The route connector: punctuation to read, but an icon to draw. */
export function RouteArrowIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Glyph {...props}>
      <path d="M4 12h15M13 6l6 6-6 6" />
    </Glyph>
  );
}

/*
 * The icons below render at size-4 and carry a heavier stroke so they read at
 * the same optical weight as the size-6 tab icons: 1.8 on a 24 viewBox comes
 * out near 1.2px at 16px.
 */
export function ChevronRightIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Glyph strokeWidth={2.4} {...props}>
      <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />
    </Glyph>
  );
}

export function ChevronLeftIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Glyph strokeWidth={2.4} {...props}>
      <path d="M14.5 5.5 8 12l6.5 6.5" />
    </Glyph>
  );
}

/** The up/down pair iOS puts on a pop-up list row. */
export function SelectorIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Glyph strokeWidth={2.4} {...props}>
      <path d="m8.5 10 3.5-3.5 3.5 3.5M8.5 14l3.5 3.5 3.5-3.5" />
    </Glyph>
  );
}

export function SwapIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Glyph strokeWidth={2.2} {...props}>
      <path d="M4.5 8.5h15M16 5 19.5 8.5M16 12 19.5 8.5" />
      <path d="M19.5 15.5h-15M8 12 4.5 15.5M8 19 4.5 15.5" />
    </Glyph>
  );
}
