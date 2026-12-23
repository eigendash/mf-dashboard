import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_THEME, parseTheme, THEMES } from "./theme";

const css = readFileSync(join(import.meta.dirname, "../app/globals.css"), "utf8");

function readTokens(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) return {};
  const block = css.slice(start, css.indexOf("\n  }", start));
  return Object.fromEntries(
    [...block.matchAll(/--color-([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value]),
  );
}

const base = Object.fromEntries(
  [
    ...css
      .slice(css.indexOf("@theme {"), css.indexOf("\n}\n"))
      .matchAll(/--color-([\w-]+):\s*([^;]+);/g),
  ].map(([, name, value]) => [name, value]),
);

function luminance(color: string): number {
  // Every oklch value used for a surface or text here is a grey, where Y is L cubed.
  const grey = /^oklch\(([\d.]+) 0 0\)$/.exec(color);
  if (grey) return Number(grey[1]) ** 3;
  const [r, g, b] = [1, 3, 5].map((at) => {
    const channel = Number.parseInt(color.slice(at, at + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

const ON_SURFACES = [
  "foreground",
  "muted-foreground",
  "income",
  "expense",
  "balance-positive",
  "balance-negative",
  "warning-foreground",
  "liability",
];
const PAIRS = [
  ["primary-foreground", "primary"],
  ["secondary-foreground", "secondary"],
  ["accent-foreground", "accent"],
  ["popover-foreground", "popover"],
  ["warning-foreground", "warning"],
  ["success-foreground", "success"],
  ["muted-foreground", "muted"],
  ["balance-negative", "muted"],
];

describe.each(THEMES)("$label theme", ({ id }) => {
  const tokens = { ...base, ...readTokens(`[data-theme="${id}"]`) };

  it("keeps text readable on every surface", () => {
    const pairs = [
      ...ON_SURFACES.flatMap((text) => [
        [text, "card"],
        [text, "background"],
      ]),
      ...PAIRS,
    ];
    const unreadable = pairs
      .map(([text, surface]) => ({
        pair: `${text} on ${surface}`,
        ratio: contrast(tokens[text], tokens[surface]),
      }))
      .filter(({ ratio }) => !(ratio >= 4.5));
    expect(unreadable).toEqual([]);
  });
});

describe("parseTheme", () => {
  it("accepts known themes and falls back for anything else", () => {
    expect(parseTheme("dark")).toBe("dark");
    expect(parseTheme("sepia")).toBe(DEFAULT_THEME);
    expect(parseTheme(null)).toBe(DEFAULT_THEME);
  });
});
