"use client";

import { useSyncExternalStore } from "react";

/**
 * Brauzerda saqlanadigan kichik ma'lumot (savat, til, xaridor ID).
 * Sahifa yangilansa ham qoladi; xotira taqiqlangan bo'lsa ham dastur ishlayveradi.
 */
export function createStore<T>(key: string, initial: T, isValid: (value: unknown) => value is T) {
  let value = initial;
  let loaded = false;
  const listeners = new Set<() => void>();

  function get(): T {
    if (!loaded && typeof window !== "undefined") {
      loaded = true;
      try {
        const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
        if (isValid(parsed)) value = parsed;
      } catch {
        // Buzilgan yoki taqiqlangan xotira: boshlang'ich qiymat qoladi.
      }
    }
    return value;
  }

  function set(next: T): void {
    get();
    value = next;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Saqlanmasa ham shu sahifada ishlaydi.
    }
    listeners.forEach((listener) => listener());
  }

  function subscribe(listener: () => void): () => void {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== key) return;
      value = initial;
      loaded = false;
      listener();
    };
    listeners.add(listener);
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }

  return { get, set, subscribe, initial };
}

export type Store<T> = ReturnType<typeof createStore<T>>;

export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, () => store.initial);
}
