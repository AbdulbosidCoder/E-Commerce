import { beforeEach, describe, expect, it } from "vitest";

import { addToCart, cartStore, clearCart, MAX_LINES, removeFromCart } from "./cart";

describe("savat", () => {
  beforeEach(clearCart);

  it("bir xil variantni bitta qatorga yig'adi va qoldiqdan oshmaydi", () => {
    expect([addToCart(1, 2), addToCart(1, 2), addToCart(1, 2)]).toEqual([true, true, false]);
    expect(cartStore.get()).toEqual([{ variantId: 1, quantity: 2 }]);
  });

  it("server qabul qiladigan qatorlar sonidan oshmaydi", () => {
    for (let id = 1; id <= MAX_LINES; id++) addToCart(id, 5);
    expect(addToCart(999, 5)).toBe(false);
    removeFromCart([1]);
    expect(addToCart(999, 5)).toBe(true);
  });
});
