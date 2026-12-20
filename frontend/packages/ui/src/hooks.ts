"use client";

import { DEFAULT_LOCALE, isLocale, type Locale, type MessageKey, messages, translator } from "@sanad/i18n";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { createStore, useStore } from "./store";
import { type AccentName, accents, type ThemeName } from "./tokens";

export const localeStore = createStore<Locale>("sanad-locale", DEFAULT_LOCALE, isLocale);

/** Tanlangan til va tarjima funksiyasi. */
export function useT() {
  const locale = useStore(localeStore);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  const t = useMemo(() => translator(locale), [locale]);
  return { locale, t };
}

/** Serverdan ma'lumot oladi. `key` o'zgarsa qayta yuklaydi, `null` bo'lsa kutadi. */
export function useApi<T>(key: string | null, load: () => Promise<T>) {
  const [state, setState] = useState<{ key: string | null; data?: T; error?: unknown }>({ key: null });
  const [version, setVersion] = useState(0);
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });

  useEffect(() => {
    if (key === null) return;
    let live = true;
    loadRef.current().then(
      (data) => live && setState({ key, data }),
      (error: unknown) => live && setState((old) => ({ key, error, data: old.key === key ? old.data : undefined })),
    );
    return () => {
      live = false;
    };
  }, [key, version]);

  const current = state.key === key ? state : { key };
  return {
    data: current.data,
    error: current.error,
    loading: key !== null && current.data === undefined && current.error === undefined,
    reload: useCallback(() => setVersion((v) => v + 1), []),
    setData: useCallback((data: T) => setState({ key, data }), [key]),
  };
}

interface PageOf<T> {
  results: T[];
  next_page: number | null;
}

/** Uzun ro'yxat: birinchi sahifa va "yana ko'rsatish". */
export function usePages<T extends { id: number }>(key: string, load: (page: number) => Promise<PageOf<T>>) {
  const first = useApi(key, () => load(1));
  const [more, setMore] = useState<{ base?: PageOf<T>; items: T[]; next: number | null; error?: unknown }>({
    items: [],
    next: null,
  });
  const [busy, setBusy] = useState(false);
  // Birinchi sahifa yangilansa (filtr o'zgarsa), eski davomi tashlab yuboriladi.
  const extra = first.data && more.base === first.data ? more : undefined;
  const next = extra ? extra.next : (first.data?.next_page ?? null);

  async function loadMore() {
    const base = first.data;
    if (!base || next === null || busy) return;
    setBusy(true);
    const had = extra?.items ?? [];
    try {
      const page = await load(next);
      setMore({ base, items: [...had, ...page.results], next: page.next_page });
    } catch (error) {
      setMore({ base, items: had, next, error });
    } finally {
      setBusy(false);
    }
  }

  const items = useMemo(() => {
    const all = [...(first.data?.results ?? []), ...(extra?.items ?? [])];
    // Orada yangi yozuv qo'shilsa, sahifalar siljib bitta yozuv ikki marta kelishi mumkin.
    return [...new Map(all.map((item) => [item.id, item])).values()];
  }, [first.data, extra]);

  return {
    items,
    loading: first.loading,
    error: first.error ?? extra?.error,
    reload: first.reload,
    hasMore: next !== null,
    loadMore,
    busy,
  };
}

/** Yozish to'xtagandan keyin yangilanadi: har harfda so'rov ketmaydi. */
export function useDebounced<T>(value: T, ms = 300): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

interface ErrorLike {
  code?: string;
  detail?: string;
}

/** Xato kodini foydalanuvchi tilidagi matnga aylantiradi. */
export function errorText(locale: Locale, error: unknown): string {
  const { code = "", detail } = (error ?? {}) as ErrorLike;
  const key = `problem.${code.split(".").pop()}`;
  const known = messages[locale];
  return key in known ? known[key as MessageKey] : detail || known["error.title"];
}

/** Kategoriya nomi tanlangan tilda; tarjimasi yo'q bo'lsa o'zbekchasi. */
export function categoryName(locale: Locale, c: { name: string; name_ru: string; name_en: string }): string {
  return (locale === "ru" ? c.name_ru : locale === "en" ? c.name_en : "") || c.name;
}

// ---------- Mavzu va rang: haqiqiy holat `<html data-theme data-accent>` da turadi

const DARK = "(prefers-color-scheme: dark)";

function subscribe(listener: () => void): () => void {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributeFilter: ["data-theme", "data-accent"] });
  const system = window.matchMedia(DARK);
  system.addEventListener("change", listener);
  return () => {
    observer.disconnect();
    system.removeEventListener("change", listener);
  };
}

/** Hozir ekranda qaysi mavzu: "tizimdagidek" bo'lsa, telefon sozlamasidan olinadi. */
export function useThemeName(): ThemeName {
  return useSyncExternalStore(
    subscribe,
    () => {
      const chosen = document.documentElement.dataset.theme;
      return chosen === "light" || chosen === "dark" ? chosen : window.matchMedia(DARK).matches ? "dark" : "light";
    },
    () => "light",
  );
}

export function useAccent(): AccentName {
  return useSyncExternalStore(
    subscribe,
    () => {
      const chosen = document.documentElement.dataset.accent ?? "";
      return chosen in accents ? (chosen as AccentName) : "green";
    },
    () => "green",
  );
}
