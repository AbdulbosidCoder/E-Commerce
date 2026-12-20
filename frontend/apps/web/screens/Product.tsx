"use client";

import type { Product, Variant } from "@sanad/api-client";
import {
  Button,
  Chips,
  LoadError,
  Loading,
  PageHeader,
  Photo,
  Price,
  Screen,
  Stepper,
  useApi,
  useStore,
  useT,
} from "@sanad/ui";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";

import { api } from "@/lib/api";
import { addToCart, cartStore, MAX_LINES, MAX_QUANTITY, setQuantity } from "@/lib/cart";

export function ProductScreen() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, error, loading, reload } = useApi(`product-${id}`, () => api.product(id));
  const back = () => (window.history.length > 1 ? router.back() : router.push("/"));

  if (data) return <Details product={data} onBack={back} />;
  return (
    <>
      <PageHeader title="" onBack={back} />
      <Screen>
        {loading && <Loading />}
        {!!error && <LoadError error={error} onRetry={reload} />}
      </Screen>
    </>
  );
}

function Details({ product, onBack }: { product: Product; onBack: () => void }) {
  const { t } = useT();
  const router = useRouter();
  const { variants } = product;
  const [chosen, setChosen] = useState<Variant | undefined>(() => variants.find((v) => v.stock > 0) ?? variants[0]);
  const cart = useStore(cartStore);
  const inCart = cart.find((line) => line.variantId === chosen?.id);

  const sizes = [...new Set(variants.map((v) => v.size))];
  const sameSize = variants.filter((v) => v.size === chosen?.size);

  function pickSize(size: string) {
    const options = variants.filter((v) => v.size === size);
    const keepColor = options.find((v) => v.color === chosen?.color && v.stock > 0);
    setChosen(keepColor ?? options.find((v) => v.stock > 0) ?? options[0]);
  }

  const bar = !chosen?.stock ? (
    <Button className="w-full" disabled>
      {t("catalog.soldOut")}
    </Button>
  ) : inCart ? (
    <>
      <Stepper
        value={inCart.quantity}
        max={Math.min(chosen.stock, MAX_QUANTITY)}
        onChange={(quantity) => setQuantity(chosen.id, quantity)}
      />
      <Button className="flex-1" onClick={() => router.push("/cart")}>
        {t("product.goToCart")}
      </Button>
    </>
  ) : (
    <Button className="w-full" disabled={cart.length >= MAX_LINES} onClick={() => addToCart(chosen.id, chosen.stock)}>
      {cart.length >= MAX_LINES ? t("cart.full") : t("product.addToCart")}
    </Button>
  );

  return (
    <>
      <PageHeader title={product.title} onBack={onBack} />
      <Screen bar={bar}>
        <Gallery product={product} />
        <div className="flex flex-col gap-1">
          <h2 className="break-words font-display text-xl font-bold">{product.title}</h2>
          {chosen && <Price large amount={chosen.price} old={chosen.old_price} />}
          {!!chosen?.stock && chosen.stock <= 5 && (
            <p className="text-sm text-warning-fg">{t("cart.onlyLeft", { count: chosen.stock })}</p>
          )}
        </div>

        {sizes.some(Boolean) && (
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-medium text-ink-muted">{t("product.size")}</h3>
            <Chips
              wrap
              label={t("product.size")}
              value={chosen?.size}
              onChange={pickSize}
              options={sizes.map((size) => ({
                value: size,
                label: size || "—",
                disabled: !variants.some((v) => v.size === size && v.stock > 0),
              }))}
            />
          </section>
        )}
        {variants.some((v) => v.color) && (
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-medium text-ink-muted">{t("product.color")}</h3>
            <Chips
              wrap
              label={t("product.color")}
              value={chosen?.id}
              onChange={(id) => setChosen(variants.find((v) => v.id === id))}
              options={sameSize.map((v) => ({ value: v.id, label: v.color || "—", disabled: !v.stock }))}
            />
          </section>
        )}
        {product.description && (
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-medium text-ink-muted">{t("product.description")}</h3>
            <p className="whitespace-pre-line break-words">{product.description}</p>
          </section>
        )}
      </Screen>
    </>
  );
}

/** Barmoq bilan suriladigan rasmlar. */
function Gallery({ product }: { product: Product }) {
  const { t } = useT();
  const [current, setCurrent] = useState(0);
  const count = product.images.length;
  return (
    <div className="relative -mx-4 -mt-4">
      <div
        role="region"
        aria-label={t("product.photos")}
        tabIndex={0}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto"
        onScroll={(e) => setCurrent(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
      >
        {product.images.map((image, i) => (
          <Photo
            key={image.id}
            src={image.image}
            alt={`${product.title} ${i + 1}/${count}`}
            eager={i === 0}
            className="aspect-square max-h-[70vh] w-full shrink-0 snap-center"
          />
        ))}
      </div>
      {count > 1 && (
        <span
          aria-hidden="true"
          className="absolute bottom-3 right-4 rounded-pill bg-hero/70 px-3 py-1 text-xs font-semibold tabular-nums text-hero-fg"
        >
          {current + 1} / {count}
        </span>
      )}
    </div>
  );
}
