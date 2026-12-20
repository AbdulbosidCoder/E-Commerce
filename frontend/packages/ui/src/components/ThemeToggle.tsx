"use client";

import { type Locale, t } from "@sanad/i18n";

import { useThemeName } from "../hooks";
import { applyTheme } from "../theme";

const ICONS = {
  light: "M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6 4.2 4.2M19.8 19.8l-1.4-1.4M5.6 18.4l-1.4 1.4M19.8 4.2l-1.4 1.4M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z",
  dark: "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z",
};
const LABELS = { light: "theme.whiteGreen", dark: "theme.blackGreen" } as const;

/** Oq va qora orasida almashtiradi: har bosishda ekran o'zgaradi. Tanlanmaguncha telefon sozlamasi ishlaydi. */
export function ThemeToggle({ locale }: { locale: Locale }) {
  const theme = useThemeName();
  const label = `${t(locale, "theme.toggle")}: ${t(locale, LABELS[theme])}`;
  return (
    <button
      type="button"
      onClick={() => applyTheme(theme === "light" ? "dark" : "light")}
      aria-label={label}
      title={label}
      className="inline-flex h-11 items-center gap-2 rounded-md border border-line bg-surface px-3 text-sm font-semibold text-ink hover:bg-surface-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
    >
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d={ICONS[theme]} />
      </svg>
      <span className="hidden sm:inline">{t(locale, LABELS[theme])}</span>
    </button>
  );
}
