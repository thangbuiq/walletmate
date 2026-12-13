/**
 * Color themes: Classic, seven of the most loved editor themes and a monochrome
 * "Nothing" theme (extra styling in app/nothing.css). Each has a dark and a light variant; light/dark is chosen
 * separately (next-themes), the theme picks the whole palette: surfaces,
 * text, accent, semantic colors and chart colors.
 *
 * Kept free of client code: the root layout imports the CSS and boot script.
 */

type Variant = {
  /** Variant name shown in the picker, e.g. "Mocha". */
  name: string;
  bg: string;
  card: string;
  border: string;
  fg: string;
  dim: string;
  muted: string;
  primary: string;
  onPrimary: string;
  red: string;
  green: string;
  yellow: string;
  charts: [string, string, string, string, string, string, string, string];
};

type Theme = { id: string; name: string; dark: Variant; light: Variant };

export const PALETTES = [
  {
    id: "classic",
    name: "Classic",
    // Mirrors the base variables in globals.css (no override is emitted).
    dark: {
      name: "Mint",
      bg: "#080f10",
      card: "#0d1a1c",
      border: "#1e2f31",
      fg: "#e8f0f0",
      dim: "#7a9ea0",
      muted: "#3a5255",
      primary: "#4fffb0",
      onPrimary: "#080f10",
      red: "#ff4d4d",
      green: "#3fd68a",
      yellow: "#ffaa00",
      charts: [
        "#5ef0b0",
        "#6cb8ff",
        "#f2b84b",
        "#f08cc0",
        "#4fc4cf",
        "#b08cf2",
        "#9ad35c",
        "#f2986a",
      ],
    },
    light: {
      name: "Blue",
      bg: "#f7f8fc",
      card: "#ffffff",
      border: "#dde1ec",
      fg: "#1a1d2e",
      dim: "#646b82",
      muted: "#9ba3b5",
      primary: "#4560e6",
      onPrimary: "#ffffff",
      red: "#cc3a3a",
      green: "#1d8449",
      yellow: "#9a6a0c",
      charts: [
        "#4f6df5",
        "#7c5cf2",
        "#e6a832",
        "#f06595",
        "#2da562",
        "#36b5c4",
        "#f5894f",
        "#9ba3b5",
      ],
    },
  },
  {
    id: "catppuccin",
    name: "Catppuccin",
    dark: {
      name: "Mocha",
      bg: "#181825",
      card: "#1e1e2e",
      border: "#313244",
      fg: "#cdd6f4",
      dim: "#a6adc8",
      muted: "#7f849c",
      primary: "#cba6f7",
      onPrimary: "#11111b",
      red: "#f38ba8",
      green: "#a6e3a1",
      yellow: "#f9e2af",
      charts: [
        "#cba6f7",
        "#89b4fa",
        "#fab387",
        "#f5c2e7",
        "#94e2d5",
        "#f9e2af",
        "#a6e3a1",
        "#b4befe",
      ],
    },
    light: {
      name: "Latte",
      bg: "#e6e9ef",
      card: "#eff1f5",
      border: "#ccd0da",
      fg: "#4c4f69",
      dim: "#6c6f85",
      muted: "#8c8fa1",
      primary: "#8839ef",
      onPrimary: "#eff1f5",
      red: "#d20f39",
      green: "#40a02b",
      yellow: "#df8e1d",
      charts: [
        "#8839ef",
        "#1e66f5",
        "#fe640b",
        "#ea76cb",
        "#179299",
        "#df8e1d",
        "#40a02b",
        "#7287fd",
      ],
    },
  },
  {
    id: "dracula",
    name: "Dracula",
    dark: {
      name: "Dracula",
      bg: "#21222c",
      card: "#282a36",
      border: "#44475a",
      fg: "#f8f8f2",
      dim: "#c0c4dc",
      muted: "#6272a4",
      primary: "#bd93f9",
      onPrimary: "#21222c",
      red: "#ff5555",
      green: "#50fa7b",
      yellow: "#f1fa8c",
      charts: [
        "#bd93f9",
        "#8be9fd",
        "#ffb86c",
        "#ff79c6",
        "#50fa7b",
        "#f1fa8c",
        "#6272a4",
        "#ff5555",
      ],
    },
    light: {
      name: "Alucard",
      bg: "#fffbeb",
      card: "#ffffff",
      border: "#cfcfde",
      fg: "#1f1f1f",
      dim: "#4a4635",
      muted: "#6c664b",
      primary: "#644ac9",
      onPrimary: "#fffbeb",
      red: "#cb3a2a",
      green: "#14710a",
      yellow: "#846e15",
      charts: [
        "#644ac9",
        "#036a96",
        "#a34d14",
        "#a3144d",
        "#14710a",
        "#846e15",
        "#6c664b",
        "#cb3a2a",
      ],
    },
  },
  {
    id: "tokyonight",
    name: "Tokyo Night",
    dark: {
      name: "Night",
      bg: "#16161e",
      card: "#1a1b26",
      border: "#292e42",
      fg: "#c0caf5",
      dim: "#a9b1d6",
      muted: "#565f89",
      primary: "#7aa2f7",
      onPrimary: "#16161e",
      red: "#f7768e",
      green: "#9ece6a",
      yellow: "#e0af68",
      charts: [
        "#7aa2f7",
        "#bb9af7",
        "#ff9e64",
        "#7dcfff",
        "#73daca",
        "#e0af68",
        "#9ece6a",
        "#f7768e",
      ],
    },
    light: {
      name: "Day",
      bg: "#d0d5e3",
      card: "#e1e2e7",
      border: "#c4c8da",
      fg: "#3760bf",
      dim: "#6172b0",
      muted: "#848cb5",
      primary: "#2e7de9",
      onPrimary: "#e1e2e7",
      red: "#f52a65",
      green: "#587539",
      yellow: "#8c6c3e",
      charts: [
        "#2e7de9",
        "#9854f1",
        "#b15c00",
        "#007197",
        "#118c74",
        "#8c6c3e",
        "#587539",
        "#f52a65",
      ],
    },
  },
  {
    id: "gruvbox",
    name: "Gruvbox",
    dark: {
      name: "Dark",
      bg: "#282828",
      card: "#32302f",
      border: "#504945",
      fg: "#ebdbb2",
      dim: "#d5c4a1",
      muted: "#928374",
      primary: "#fe8019",
      onPrimary: "#282828",
      red: "#fb4934",
      green: "#b8bb26",
      yellow: "#fabd2f",
      charts: [
        "#fe8019",
        "#83a598",
        "#fabd2f",
        "#d3869b",
        "#8ec07c",
        "#b8bb26",
        "#fb4934",
        "#a89984",
      ],
    },
    light: {
      name: "Light",
      bg: "#f2e5bc",
      card: "#fbf1c7",
      border: "#d5c4a1",
      fg: "#3c3836",
      dim: "#504945",
      muted: "#928374",
      primary: "#af3a03",
      onPrimary: "#fbf1c7",
      red: "#9d0006",
      green: "#79740e",
      yellow: "#b57614",
      charts: [
        "#af3a03",
        "#076678",
        "#b57614",
        "#8f3f71",
        "#427b58",
        "#79740e",
        "#9d0006",
        "#7c6f64",
      ],
    },
  },
  {
    id: "nord",
    name: "Nord",
    dark: {
      name: "Polar Night",
      bg: "#2e3440",
      card: "#3b4252",
      border: "#434c5e",
      fg: "#eceff4",
      dim: "#d8dee9",
      muted: "#7b88a1",
      primary: "#88c0d0",
      onPrimary: "#2e3440",
      red: "#bf616a",
      green: "#a3be8c",
      yellow: "#ebcb8b",
      charts: [
        "#88c0d0",
        "#81a1c1",
        "#d08770",
        "#b48ead",
        "#8fbcbb",
        "#ebcb8b",
        "#a3be8c",
        "#5e81ac",
      ],
    },
    light: {
      name: "Snow Storm",
      bg: "#e5e9f0",
      card: "#eceff4",
      border: "#d8dee9",
      fg: "#2e3440",
      dim: "#4c566a",
      muted: "#7b88a1",
      primary: "#5e81ac",
      onPrimary: "#eceff4",
      red: "#bf616a",
      green: "#6a8e54",
      yellow: "#c08c2c",
      charts: [
        "#5e81ac",
        "#81a1c1",
        "#d08770",
        "#b48ead",
        "#8fbcbb",
        "#ebcb8b",
        "#a3be8c",
        "#88c0d0",
      ],
    },
  },
  {
    id: "one",
    name: "One",
    dark: {
      name: "One Dark",
      bg: "#21252b",
      card: "#282c34",
      border: "#3e4451",
      fg: "#d7dae0",
      dim: "#abb2bf",
      muted: "#5c6370",
      primary: "#61afef",
      onPrimary: "#21252b",
      red: "#e06c75",
      green: "#98c379",
      yellow: "#e5c07b",
      charts: [
        "#61afef",
        "#c678dd",
        "#d19a66",
        "#56b6c2",
        "#98c379",
        "#e5c07b",
        "#e06c75",
        "#828997",
      ],
    },
    light: {
      name: "One Light",
      bg: "#fafafa",
      card: "#ffffff",
      border: "#e5e5e6",
      fg: "#383a42",
      dim: "#696c77",
      muted: "#a0a1a7",
      primary: "#4078f2",
      onPrimary: "#ffffff",
      red: "#e45649",
      green: "#50a14f",
      yellow: "#c18401",
      charts: [
        "#4078f2",
        "#a626a4",
        "#986801",
        "#0184bc",
        "#50a14f",
        "#c18401",
        "#e45649",
        "#a0a1a7",
      ],
    },
  },
  {
    id: "solarized",
    name: "Solarized",
    dark: {
      name: "Dark",
      bg: "#002b36",
      card: "#073642",
      border: "#124e5c",
      fg: "#eee8d5",
      dim: "#93a1a1",
      muted: "#657b83",
      primary: "#268bd2",
      onPrimary: "#fdf6e3",
      red: "#dc322f",
      green: "#859900",
      yellow: "#b58900",
      charts: [
        "#268bd2",
        "#2aa198",
        "#cb4b16",
        "#d33682",
        "#6c71c4",
        "#b58900",
        "#859900",
        "#dc322f",
      ],
    },
    light: {
      name: "Light",
      bg: "#eee8d5",
      card: "#fdf6e3",
      border: "#ddd6c1",
      fg: "#073642",
      dim: "#586e75",
      muted: "#93a1a1",
      primary: "#268bd2",
      onPrimary: "#fdf6e3",
      red: "#dc322f",
      green: "#859900",
      yellow: "#b58900",
      charts: [
        "#268bd2",
        "#2aa198",
        "#cb4b16",
        "#d33682",
        "#6c71c4",
        "#b58900",
        "#859900",
        "#dc322f",
      ],
    },
  },
  {
    id: "nothing",
    name: "Nothing",
    dark: {
      name: "OLED",
      bg: "#000000",
      card: "#141414",
      border: "#262626",
      fg: "#ffffff",
      dim: "#8e8e93",
      muted: "#8e8e93",
      primary: "#ffffff",
      onPrimary: "#000000",
      red: "#d71921",
      green: "#ffffff",
      yellow: "#8e8e93",
      charts: [
        "#ffffff",
        "#8e8e93",
        "#d1d1d6",
        "#5c5c60",
        "#e8e8ed",
        "#74747a",
        "#b8b8bd",
        "#48484c",
      ],
    },
    light: {
      name: "Paper",
      bg: "#f4f4f2",
      card: "#ffffff",
      border: "#dededb",
      fg: "#000000",
      dim: "#5c5c60",
      muted: "#6e6e73",
      primary: "#000000",
      onPrimary: "#f4f4f2",
      red: "#d71921",
      green: "#000000",
      yellow: "#5c5c60",
      charts: [
        "#000000",
        "#8e8e93",
        "#3a3a3c",
        "#b4b4b8",
        "#1c1c1e",
        "#74747a",
        "#58585c",
        "#c9c9cc",
      ],
    },
  },
] as const satisfies readonly Theme[];

export type PaletteId = (typeof PALETTES)[number]["id"];

export const PALETTE_STORAGE_KEY = "walletmate-palette";

function variantCss(selector: string, v: Variant) {
  const mix = (pct: number, base: string) =>
    `color-mix(in srgb, ${v.primary} ${pct}%, ${base})`;
  const lines = [
    `--background:${v.bg}`,
    `--foreground:${v.fg}`,
    `--card:${v.card}`,
    `--muted:${v.muted}`,
    `--muted-background:${v.card}`,
    // Theme border colors are tuned for editors and read as almost invisible
    // on cards: pull them 18% toward the text color so edges stay clear.
    `--border:color-mix(in oklab, ${v.border}, ${v.fg} 18%)`,
    `--primary:${v.primary}`,
    `--primary-foreground:${v.onPrimary}`,
    `--accent:${v.primary}`,
    `--accent-foreground:${v.onPrimary}`,
    `--destructive:${v.red}`,
    `--success:${v.green}`,
    `--warning:${v.yellow}`,
    `--text-dim:${v.dim}`,
    `--accent-dim:${mix(18, v.card)}`,
    ...v.charts.map((c, i) => `--chart-${i + 1}:${c}`),
    `--glow:${mix(40, "transparent")}`,
    `--glow-subtle:${mix(15, "transparent")}`,
    `--glass-border-hover:${mix(30, "transparent")}`,
  ];
  return `${selector}{${lines.join(";")}}`;
}

/**
 * CSS for every theme except Classic (which is the stylesheet's default).
 * `.dark[data-palette=x]` outranks the plain `.dark` rules in globals.css.
 */
export const PALETTE_CSS = PALETTES.filter((p) => p.id !== "classic")
  .flatMap((p) => [
    variantCss(`.dark[data-palette="${p.id}"]`, p.dark),
    variantCss(`.light[data-palette="${p.id}"]`, p.light),
  ])
  .join("\n");

/**
 * Runs before the first paint so a saved theme never flashes the default.
 * Nothing replaced Rosé Pine, so its users are moved over.
 */
export const PALETTE_BOOT_SCRIPT = `try{var k=${JSON.stringify(
  PALETTE_STORAGE_KEY,
)},p=localStorage.getItem(k);if(p==="rosepine"){p="nothing";localStorage.setItem(k,p)}if(p&&${JSON.stringify(
  PALETTES.map((p) => p.id),
)}.indexOf(p)>=0)document.documentElement.dataset.palette=p}catch(e){}`;

/** Switches the page to a theme right away (the boot script covers reloads). */
export function applyPalette(id: PaletteId) {
  document.documentElement.dataset.palette = id;
}
