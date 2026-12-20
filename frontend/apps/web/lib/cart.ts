import { createStore } from "@sanad/ui";

export interface CartLine {
  variantId: number;
  quantity: number;
}

export const MAX_QUANTITY = 99;
export const MAX_LINES = 50;

const isCart = (value: unknown): value is CartLine[] =>
  Array.isArray(value) &&
  value.every((line) => Number.isInteger(line?.variantId) && Number.isInteger(line?.quantity) && line.quantity > 0);

/** Savatda faqat variant va soni turadi; narx va qoldiq har safar serverdan olinadi. */
export const cartStore = createStore<CartLine[]>("sanad-cart", [], isCart);

/** Qo'shildimi: savat to'lgan yoki qoldiq tugagan bo'lsa `false`. */
export function addToCart(variantId: number, stock: number): boolean {
  const lines = cartStore.get();
  const line = lines.find((l) => l.variantId === variantId);
  if (line) {
    if (line.quantity >= Math.min(stock, MAX_QUANTITY)) return false;
    setQuantity(variantId, line.quantity + 1);
    return true;
  }
  if (lines.length >= MAX_LINES || stock < 1) return false;
  cartStore.set([...lines, { variantId, quantity: 1 }]);
  return true;
}

export function setQuantity(variantId: number, quantity: number): void {
  cartStore.set(cartStore.get().map((l) => (l.variantId === variantId ? { ...l, quantity } : l)));
}

export function removeFromCart(variantIds: number[]): void {
  cartStore.set(cartStore.get().filter((l) => !variantIds.includes(l.variantId)));
}

export function clearCart(): void {
  cartStore.set([]);
}
