"use client";

import type { CartVariant } from "@sanad/api-client";
import { useApi, useStore } from "@sanad/ui";
import { useEffect } from "react";

import { api } from "./api";
import { cartStore, MAX_QUANTITY, removeFromCart } from "./cart";

export interface CartRow {
  variant: CartVariant;
  quantity: number;
  /** Shu variantdan ko'pi bilan nechta olish mumkin. */
  max: number;
}

/** Savat qatorlari serverdagi hozirgi narx va qoldiq bilan. */
export function useCart() {
  const lines = useStore(cartStore);
  // Faqat tarkibi o'zgarsa qayta so'raydi, soni o'zgarsa emas.
  const ids = lines.map((l) => l.variantId);
  const key = ids.length ? [...ids].sort((a, b) => a - b).join(",") : null;
  const { data, error, loading, reload } = useApi(key, () => api.cartVariants(ids));

  // Sotuvchi o'chirib yuborgan variantlar savatdan ham chiqadi.
  useEffect(() => {
    if (!data) return;
    const known = new Set(data.map((v) => v.id));
    const gone = cartStore.get().filter((l) => !known.has(l.variantId) && key?.split(",").includes(String(l.variantId)));
    if (gone.length) removeFromCart(gone.map((l) => l.variantId));
  }, [data, key]);

  const variants = new Map(data?.map((v) => [v.id, v]));
  const rows: CartRow[] = lines.flatMap(({ variantId, quantity }) => {
    const variant = variants.get(variantId);
    if (!variant) return [];
    return [{ variant, quantity, max: variant.available ? Math.min(variant.stock, MAX_QUANTITY) : 0 }];
  });
  return {
    rows,
    empty: lines.length === 0,
    total: rows.reduce((sum, row) => sum + row.variant.price * row.quantity, 0),
    ready: rows.length > 0 && rows.length === lines.length && rows.every((row) => row.quantity <= row.max),
    loading,
    error,
    reload,
  };
}
