// Bu faylni server ham o'qiydi (layout), shuning uchun React hook'lari hooks.ts da.
import type { AccentName, ThemeName } from "./tokens";

export const THEME_STORAGE_KEY = "sanad-theme";
export const ACCENT_STORAGE_KEY = "sanad-accent";

/** `<html data-...>` va xotiraga yozadi; `null` - standart holat. */
function save(attribute: "theme" | "accent", key: string, value: string | null): void {
  const { dataset } = document.documentElement;
  if (value === null) delete dataset[attribute];
  else dataset[attribute] = value;
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Storage can be blocked (private mode); the choice still applies for this page.
  }
}

export function applyTheme(theme: ThemeName): void {
  save("theme", THEME_STORAGE_KEY, theme);
}

export function applyAccent(accent: AccentName): void {
  save("accent", ACCENT_STORAGE_KEY, accent === "green" ? null : accent);
}

/**
 * Inline <head> script: applies the saved theme before the first paint,
 * so a dark-mode user never sees a white flash.
 */
export const themeInitScript = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t;var a=localStorage.getItem("${ACCENT_STORAGE_KEY}");if(a)document.documentElement.dataset.accent=a;}catch(e){}})();`;
