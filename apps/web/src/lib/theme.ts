export const THEMES = [
  { id: "cool", label: "Cool", swatch: ["#f6f8fb", "#1e3a5f", "#1d5fa8", "#a2195b"] },
  { id: "neutral", label: "Neutral", swatch: ["#fafafa", "#262626", "#737373", "#a11d2e"] },
  { id: "warm", label: "Warm", swatch: ["#fafafa", "#262626", "#256a82", "#9c3f00"] },
  { id: "dark", label: "Dark", swatch: ["#0d1117", "#d5deea", "#6cb6e8", "#f28bb5"] },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];

export const DEFAULT_THEME: ThemeId = "cool";
const STORAGE_KEY = "theme";
const CHANGE_EVENT = "themechange";

export function parseTheme(value: unknown): ThemeId {
  return THEMES.find(({ id }) => id === value)?.id ?? DEFAULT_THEME;
}

/** Runs in <head> before the first paint, so a saved theme never flashes the default one. */
export const THEME_SCRIPT = `(function(){var t;try{t=localStorage.getItem("${STORAGE_KEY}")}catch(e){}
document.documentElement.dataset.theme=${JSON.stringify(THEMES.map(({ id }) => id))}.indexOf(t)<0?"${DEFAULT_THEME}":t})()`;

export function getTheme(): ThemeId {
  return parseTheme(document.documentElement.dataset.theme);
}

export function setTheme(theme: ThemeId): void {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Storage can be blocked; the theme then lasts until the page is closed.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeToTheme(onChange: () => void): () => void {
  // Another tab changed it.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    document.documentElement.dataset.theme = parseTheme(event.newValue);
    onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}
