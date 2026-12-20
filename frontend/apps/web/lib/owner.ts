import { createStore, useUser } from "@sanad/ui";
import { useEffect } from "react";

import { clearCart } from "./cart";
import { contactStore } from "./contact";

const isOwner = (v: unknown): v is number | null => typeof v === "number";
const ownerStore = createStore<number | null>("sanad-owner", null, isOwner);

/** Shu qurilmaga boshqa odam kirsa, oldingisining savati va manzili unga ko'rinmaydi. */
export function useDeviceOwner(): void {
  const id = useUser()?.id;
  useEffect(() => {
    const last = ownerStore.get();
    if (id === undefined || id === last) return;
    if (last !== null) {
      clearCart();
      contactStore.set(null);
    }
    ownerStore.set(id);
  }, [id]);
}
