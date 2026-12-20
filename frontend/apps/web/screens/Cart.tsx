"use client";

import { formatMoney } from "@sanad/i18n";
import { Button, Empty, Icon, LoadError, Loading, PageHeader, Photo, Price, Screen, Stepper, useT } from "@sanad/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { removeFromCart, setQuantity } from "@/lib/cart";
import { useCart } from "@/lib/useCart";

export function CartScreen() {
  const { locale, t } = useT();
  const router = useRouter();
  const cart = useCart();

  const bar = cart.rows.length > 0 && (
    <>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-ink-muted">{t("cart.total")}</p>
        <p className="truncate text-lg font-bold tabular-nums">{formatMoney(locale, cart.total)}</p>
      </div>
      <Button disabled={!cart.ready} onClick={() => router.push("/checkout")}>
        {t("cart.checkout")}
      </Button>
    </>
  );

  return (
    <>
      <PageHeader title={t("nav.cart")} />
      <Screen bar={bar}>
        {cart.empty && (
          <Empty text={t("cart.empty")}>
            <Button onClick={() => router.push("/")}>{t("cart.toCatalog")}</Button>
          </Empty>
        )}
        {cart.loading && <Loading />}
        {!!cart.error && <LoadError error={cart.error} onRetry={cart.reload} />}
        {cart.rows.map(({ variant, quantity, max }) => (
          <article key={variant.id} className="flex gap-3 rounded-xl border border-line bg-surface p-3">
            <Link href={`/product/${variant.product_id}`} className="shrink-0">
              <Photo src={variant.thumb} alt={variant.title} className="h-24 w-24 rounded-md" />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex items-start gap-1">
                <h2 className="min-w-0 flex-1 break-words text-[15px] font-semibold">{variant.title}</h2>
                <button
                  type="button"
                  aria-label={`${t("common.delete")}: ${variant.title}`}
                  onClick={() => removeFromCart([variant.id])}
                  className="-mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center text-ink-muted"
                >
                  <Icon name="close" size={20} />
                </button>
              </div>
              <p className="text-sm text-ink-muted">{[variant.size, variant.color].filter(Boolean).join(" · ")}</p>
              {quantity > max && (
                <p role="alert" className="text-sm text-danger-fg">
                  {max ? t("cart.onlyLeft", { count: max }) : t("cart.unavailable")}
                </p>
              )}
              <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
                <Price amount={variant.price} />
                {max > 0 && (
                  <Stepper
                    value={quantity}
                    max={max}
                    // Qoldiq kamaygan bo'lsa, "minus" darhol mumkin bo'lgan songa tushiradi.
                    onChange={(next) => setQuantity(variant.id, Math.min(next, max))}
                  />
                )}
              </div>
              {quantity > max && max === 1 && (
                <Button variant="soft" onClick={() => setQuantity(variant.id, 1)}>
                  1
                </Button>
              )}
            </div>
          </article>
        ))}
      </Screen>
    </>
  );
}
