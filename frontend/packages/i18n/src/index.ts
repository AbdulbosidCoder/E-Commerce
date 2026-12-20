/**
 * Interface translations (uz / ru / en). Every UI string lives in locales/*.json;
 * components never hardcode text. Product content translations come from the API.
 */
import en from "./locales/en.json";
import ru from "./locales/ru.json";
import uz from "./locales/uz.json";

export const LOCALES = ["uz", "ru", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "uz";

export type MessageKey = keyof typeof ru;
export const messages: Record<Locale, Record<MessageKey, string>> = { uz, ru, en };

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Translate a key and fill `{name}` placeholders; falls back to Uzbek, then to the key itself. */
export function t(locale: Locale, key: MessageKey, params: Record<string, string | number> = {}): string {
  const text: string = messages[locale][key] ?? messages[DEFAULT_LOCALE][key] ?? key;
  return text.replace(/\{(\w+)\}/g, (match, name: string) => String(params[name] ?? match));
}

export type Translate = (key: MessageKey, params?: Record<string, string | number>) => string;

export function translator(locale: Locale): Translate {
  return (key, params) => t(locale, key, params);
}

/** 450000 -> "450 000 so‘m" */
export function formatMoney(locale: Locale, amount: number): string {
  return `${String(amount).replace(/\B(?=(\d{3})+$)/g, "\u00a0")}\u00a0${t(locale, "common.currency")}`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  const two = (n: number) => String(n).padStart(2, "0");
  return `${two(d.getDate())}.${two(d.getMonth() + 1)}.${d.getFullYear()} ${two(d.getHours())}:${two(d.getMinutes())}`;
}
