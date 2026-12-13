import type { SVGProps } from "react";

/**
 * "Say it, it's logged": a speech bubble with a quick bolt inside, for the
 * AI text entry. Drawn like lucide icons (24px grid, 2px round strokes).
 */
export function AiEntryIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
      <path d="M13 6.5 9.5 11h5L11 15.5" />
    </svg>
  );
}
