/**
 * Iconografía propia: trazo de 1.5 px sobre rejilla de 24, sin dependencias. Decorativa por
 * defecto (aria-hidden): el texto adyacente siempre da el nombre accesible.
 */
const PATHS = {
  map: "M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4Zm0 0v14m6-12v14",
  blocks: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM16.5 13v7M13 16.5h7",
  form: "M5 4h14v16H5zM8 8h8M8 12h8M8 16h4",
  flow: "M6 6a2 2 0 1 0 0 .01M18 6a2 2 0 1 0 0 .01M12 18a2 2 0 1 0 0 .01M8 6h8M7 8l4 8M17 8l-4 8",
  exchange: "M4 8h13l-3-3M20 16H7l3 3",
  gauge: "M4 16a8 8 0 1 1 16 0M12 16l4-5M8 20h8",
  shield: "M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Zm-3 9 2 2 4-4",
  tree: "M5 4h4v4H5zM15 10h4v4h-4zM15 17h4v4h-4zM7 8v11h8M7 12h8",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm9 16-4-4",
  help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-2.5-11.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5V14m0 3v.01",
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6 6 18",
  external: "M14 4h6v6M20 4l-9 9M18 14v5H5V6h5",
  chevronRight: "m9 6 6 6-6 6",
  chevronLeft: "m15 6-6 6 6 6",
  arrowRight: "M5 12h14m-5-5 5 5-5 5",
  home: "M4 11 12 4l8 7v9h-5v-6H9v6H4z",
  compass: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm3.5-12.5-2 5-5 2 2-5 5-2Z",
  keyboard: "M3 7h18v10H3zM7 11h.01M11 11h.01M15 11h.01M8 14h8",
  atom: "M12 12h.01M12 3c2.5 0 4.5 4 4.5 9s-2 9-4.5 9-4.5-4-4.5-9 2-9 4.5-9ZM4.2 7.5c1.2-2.2 5.7-1.9 10 .6s6.8 6.3 5.6 8.4-5.7 1.9-10-.6-6.8-6.3-5.6-8.4Zm15.6 0c1.2 2.1-1.3 5.9-5.6 8.4s-8.8 2.8-10 .6 1.3-5.9 5.6-8.4 8.8-2.8 10-.6Z",
  sliders: "M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M16 4v4M10 10v4M18 16v4",
  route: "M6 19a2 2 0 1 0 0-.01M18 5a2 2 0 1 0 0 .01M6 17V9a3 3 0 0 1 3-3h4M18 7v8a3 3 0 0 1-3 3h-4",
  play: "M7 5v14l11-7z",
  restart: "M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4",
  pen: "M4 20h4L19 9l-4-4L4 16v4Zm9-13 4 4",
  check: "m5 12 4.5 4.5L19 7",
  sidebar: "M4 5h16v14H4zM9 5v14",
  layers: "M12 4 3 9l9 5 9-5-9-5Zm-9 9 9 5 9-5",
  spark: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 18, className = "" }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
