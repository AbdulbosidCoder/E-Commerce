"use client";

import type { ProductStatus } from "@sanad/api-client";
import {
  Badge,
  Chips,
  Empty,
  Icon,
  LoadError,
  Loading,
  MoreButton,
  PageHeader,
  Photo,
  Price,
  Screen,
  SearchInput,
  useDebounced,
  usePages,
  useT,
} from "@sanad/ui";
import Link from "next/link";
import { useState } from "react";

import { api } from "@/lib/api";

const STATUSES: ProductStatus[] = ["active", "draft", "archived"];
export const STATUS_TONES = { active: "success", draft: "warning", archived: "neutral" } as const;

export function ProductsScreen() {
  const { t } = useT();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ProductStatus | "">("");
  const text = useDebounced(search.trim());
  const list = usePages(JSON.stringify([text, status]), (page) => api.products({ search: text, status, page }));

  return (
    <>
      <PageHeader
        title={t("seller.products")}
        right={
          <Link
            href="/products/new"
            className="inline-flex h-11 items-center gap-1 rounded-md bg-primary px-4 text-sm font-semibold text-primary-fg"
          >
            <Icon name="plus" size={18} />
            {t("common.add")}
          </Link>
        }
      />
      <Screen>
        <SearchInput label={t("catalog.search")} value={search} onChange={setSearch} />
        <Chips
          label={t("seller.status")}
          value={status}
          onChange={setStatus}
          options={[
            { value: "", label: t("common.all") },
            ...STATUSES.map((value) => ({ value, label: t(`product.status.${value}`) })),
          ]}
        />
        {list.loading && <Loading />}
        {!!list.error && <LoadError error={list.error} onRetry={list.reload} />}
        {!list.loading && !list.error && !list.items.length && <Empty text={t("seller.productsEmpty")} />}
        {list.items.map((product) => (
          <Link
            key={product.id}
            href={`/products/${product.id}`}
            className="flex gap-3 rounded-xl border border-line bg-surface p-3"
          >
            <Photo src={product.thumb} alt="" className="h-20 w-20 shrink-0 rounded-md" />
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="truncate font-semibold">{product.title}</span>
              <Price amount={product.min_price} old={product.old_price} />
              <span className="flex items-center justify-between gap-2">
                <span className={product.stock ? "text-sm text-ink-muted" : "text-sm text-danger-fg"}>
                  {t("seller.stockCount", { count: product.stock })}
                </span>
                <Badge tone={STATUS_TONES[product.status]}>{t(`product.status.${product.status}`)}</Badge>
              </span>
            </span>
          </Link>
        ))}
        <MoreButton list={list} />
      </Screen>
    </>
  );
}
