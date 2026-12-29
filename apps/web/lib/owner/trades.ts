import type { TradeKey } from "@ownerpilot/contracts";

/** One filled or outlined shape of a drawing on a 120 by 120 canvas. */
type Shape = { d: string; fill?: string; stroke?: string; width?: number };

const path = (d: string, fill: string): Shape => ({ d, fill });
const line = (d: string, stroke: string, width: number): Shape => ({
  d,
  stroke,
  width,
});
const circle = (x: number, y: number, r: number, fill: string) =>
  path(
    `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`,
    fill,
  );
const box = (
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
) =>
  path(
    `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`,
    fill,
  );

export type Trade = {
  name: string;
  /** Colors: main and dark carry white text, tint and accent carry dark text. */
  main: string;
  dark: string;
  tint: string;
  accent: string;
  art: Shape[];
};

export const trades: Record<TradeKey, Trade> = {
  chef: {
    name: "Chef or caterer",
    main: "#c4301c",
    dark: "#8c1b0c",
    tint: "#ffeae0",
    accent: "#ffc247",
    art: [
      line(
        "M44 18c-6-6 5-9 0-15M62 14c-6-5 5-8 0-13M80 18c-6-6 5-9 0-15",
        "#ffd9cc",
        4,
      ),
      box(8, 62, 18, 11, 5, "#e6c9bf"),
      box(94, 62, 18, 11, 5, "#e6c9bf"),
      box(20, 52, 80, 54, 12, "#ffffff"),
      path("M20 88h80v6a12 12 0 0 1-12 12H32a12 12 0 0 1-12-12z", "#e6c9bf"),
      path("M18 52a42 26 0 0 1 84 0z", "#ffc247"),
      path("M60 26a42 26 0 0 1 42 26H60z", "#f0a81e"),
      circle(60, 25, 6, "#ffffff"),
      circle(60, 74, 13, "#e8503a"),
      path("M60 64l-8-4 5 8M60 64l8-4-5 8z", "#3f8f4a"),
    ],
  },
  bar: {
    name: "Bartender",
    main: "#7a2e8e",
    dark: "#521663",
    tint: "#f6e8fa",
    accent: "#ffa3b1",
    art: [
      circle(90, 32, 17, "#b9d84c"),
      circle(90, 32, 12, "#e6f3ab"),
      line("M90 21v22M80 26l20 12M100 26l-20 12", "#b9d84c", 2.5),
      path("M18 26h84L60 74z", "#ffffff"),
      path("M31 40h58L60 72z", "#ff7f94"),
      path("M60 40h29L60 72z", "#ef5f79"),
      box(56, 70, 8, 32, 3, "#ffffff"),
      box(36, 100, 48, 8, 4, "#ffffff"),
      line("M40 14l32 38", "#ffc247", 4),
      circle(62, 42, 8, "#5f9e3c"),
      circle(65, 45, 2.5, "#d6402b"),
    ],
  },
  mech: {
    name: "Mechanic",
    main: "#1b4f8f",
    dark: "#0e3160",
    tint: "#e3eefa",
    accent: "#ffa62b",
    art: [
      circle(52, 66, 44, "#12233a"),
      circle(52, 66, 31, "#dbe5ef"),
      circle(52, 66, 24, "#b9c9d9"),
      path("M52 42a24 24 0 0 1 0 48z", "#a5b8cb"),
      circle(52, 66, 9, "#12233a"),
      circle(52, 50, 3.5, "#12233a"),
      circle(67, 61, 3.5, "#12233a"),
      circle(61, 79, 3.5, "#12233a"),
      circle(43, 79, 3.5, "#12233a"),
      circle(37, 61, 3.5, "#12233a"),
      line("M70 106L98 50", "#ffa62b", 12),
      line("M90 34l6 16 16-3", "#ffa62b", 9),
    ],
  },
  dev: {
    name: "Freelance developer",
    main: "#3b3a9e",
    dark: "#24236b",
    tint: "#eaeafb",
    accent: "#5fe0b7",
    art: [
      box(16, 22, 88, 62, 8, "#15143f"),
      box(22, 28, 76, 50, 3, "#26257a"),
      box(28, 34, 22, 5, 2, "#5fe0b7"),
      box(54, 34, 30, 5, 2, "#ffffff"),
      box(36, 44, 34, 5, 2, "#ff8f7a"),
      box(36, 54, 18, 5, 2, "#ffffff"),
      box(58, 54, 26, 5, 2, "#5fe0b7"),
      box(28, 64, 16, 5, 2, "#ffd166"),
      path("M6 84h108l-7 12a6 6 0 0 1-5 3H18a6 6 0 0 1-5-3z", "#ffffff"),
      box(46, 84, 28, 5, 2, "#c9c9ea"),
    ],
  },
  sell: {
    name: "Online seller",
    main: "#0b6b5d",
    dark: "#06463d",
    tint: "#def4ec",
    accent: "#ffb950",
    art: [
      path("M16 50l44-20 44 20-44 20z", "#7b4c20"),
      path("M60 8c8 9 8 16 0 19-8-3-8-10 0-19z", "#ffb950"),
      box(48, 28, 24, 38, 4, "#ffffff"),
      path("M60 28h8a4 4 0 0 1 4 4v34H60z", "#d9ebe5"),
      path("M16 50l44 20v44L16 94z", "#eab87f"),
      path("M104 50L60 70v44l44-20z", "#cb9055"),
      path("M16 50l44 20-12 12L4 62z", "#f6cf9f"),
      path("M104 50L60 70l12 12 44-20z", "#dea669"),
      path("M76 88l16-7v10l-16 7z", "#ffffff"),
    ],
  },
  clean: {
    name: "Cleaner",
    main: "#0b6aa3",
    dark: "#06446b",
    tint: "#dff1fb",
    accent: "#ffdf5d",
    art: [
      circle(22, 40, 9, "#8fd0f2"),
      circle(12, 62, 5, "#8fd0f2"),
      circle(32, 20, 5, "#8fd0f2"),
      path("M48 54h32l10 16v34a8 8 0 0 1-8 8H46a8 8 0 0 1-8-8V70z", "#ffffff"),
      path("M38 80h52v24a8 8 0 0 1-8 8H46a8 8 0 0 1-8-8z", "#ffdf5d"),
      path("M66 80h24v24a8 8 0 0 1-8 8H66z", "#f3c832"),
      box(54, 42, 20, 14, 2, "#cfe6f3"),
      path("M38 24h42a6 6 0 0 1 6 6v14H54l-4 8h-7l2-14h-7z", "#ff6f59"),
      path("M104 26l4 10 10 4-10 4-4 10-4-10-10-4 10-4z", "#ffffff"),
    ],
  },
  photo: {
    name: "Photographer",
    main: "#b01f62",
    dark: "#770f3f",
    tint: "#fde6ef",
    accent: "#ffbe8a",
    art: [
      path("M40 36l7-14h26l7 14z", "#f3cfdd"),
      box(10, 34, 100, 68, 13, "#ffffff"),
      box(10, 54, 100, 28, 0, "#3b0b22"),
      circle(60, 68, 29, "#ffffff"),
      circle(60, 68, 25, "#3b0b22"),
      circle(60, 68, 18, "#ffbe8a"),
      path("M60 50a18 18 0 0 1 0 36z", "#f59a55"),
      circle(60, 68, 9, "#3b0b22"),
      circle(53, 61, 4, "#ffffff"),
      box(86, 40, 16, 9, 3, "#ffbe8a"),
      circle(24, 44, 5, "#e2447f"),
    ],
  },
  other: {
    name: "Something else",
    main: "#3f6212",
    dark: "#28400a",
    tint: "#eef5dc",
    accent: "#ffc861",
    art: [
      line("M42 50V34a6 6 0 0 1 6-6h24a6 6 0 0 1 6 6v16", "#ffffff", 8),
      box(10, 48, 100, 60, 10, "#ffc861"),
      path("M10 84h100v14a10 10 0 0 1-10 10H20a10 10 0 0 1-10-10z", "#eda838"),
      box(10, 68, 100, 8, 0, "#28400a"),
      box(48, 60, 24, 26, 5, "#ffffff"),
      circle(60, 73, 5, "#28400a"),
    ],
  },
};

export const tradeKeys = Object.keys(trades) as TradeKey[];

/** Colors for everything inside an element, read by the op- styles. */
export function tradeColors(key: TradeKey) {
  const { main, dark, tint, accent } = trades[key];
  return {
    "--op-main": main,
    "--op-dark": dark,
    "--op-tint": tint,
    "--op-accent": accent,
  } as React.CSSProperties;
}
