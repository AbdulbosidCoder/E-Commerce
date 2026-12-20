"use client";

import type { Ordering } from "@sanad/api-client";
import {
  Badge,
  categoryName,
  Chips,
  Empty,
  LoadError,
  Loading,
  Logo,
  MoreButton,
  PageHeader,
  Photo,
  Price,
  Screen,
  SearchInput,
  useApi,
  useDebounced,
  usePages,
  useT,
} from "@sanad/ui";
import Link from "next/link";
import { useEffect, useState } from "react";

import { api } from "@/lib/api";

const ORDERINGS: Ordering[] = ["new", "cheap", "expensive"];
// Tovardan orqaga qaytganda qidiruv va filtr joyida qoladi.
let remembered = { search: "", category: 0, ordering: "new" as Ordering };

export function HomeScreen() {
  const { locale, t } = useT();
  const [search, setSearch] = useState(() => remembered.search);
  const [category, setCategory] = useState(() => remembered.category);
  const [ordering, setOrdering] = useState(() => remembered.ordering);
  const text = useDebounced(search.trim());

  useEffect(() => {
    remembered = { search, category, ordering };
  }, [search, category, ordering]);

  const categories = useApi("categories", api.categories);
  const list = usePages(JSON.stringify([text, category, ordering]), (page) =>
    api.products({ search: text, category: category || null, ordering, page }),
  );

  return (
    <>
      <PageHeader title={<Logo name={t("brand.name")} />} />
      <Screen>
        <SearchInput label={t("catalog.search")} value={search} onChange={setSearch} />
        {!!categories.data?.length && (
          <Chips
            label={t("catalog.categories")}
            value={category}
            onChange={setCategory}
            options={[
              { value: 0, label: t("common.all") },
              ...categories.data.map((c) => ({ value: c.id, label: categoryName(locale, c) })),
            ]}
          />
        )}
        <label className="flex items-center justify-end gap-2 text-sm text-ink-muted">
          {t("catalog.sort")}
          <select
            value={ordering}
            onChange={(e) => setOrdering(e.target.value as Ordering)}
            className="h-11 rounded-md border border-line bg-surface px-2 text-base text-ink"
          >
            {ORDERINGS.map((value) => (
              <option key={value} value={value}>
                {t(`catalog.sort.${value}`)}
              </option>
            ))}
          </select>
        </label>

        {list.loading && <Loading />}
        {!!list.error && <LoadError error={list.error} onRetry={list.reload} />}
        {!list.loading && !list.error && !list.items.length && <Empty text={t("catalog.empty")} />}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {list.items.map((product, i) => (
            <Link
              key={product.id}
              href={`/product/${product.id}`}
              className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface"
            >
              <Photo src={product.thumb} alt="" eager={i < 4} className="aspect-square w-full" />
              <span className="flex flex-1 flex-col gap-1 p-3">
                <Price amount={product.min_price} old={product.old_price} />
                <span className="line-clamp-2 break-words text-sm">{product.title}</span>
                {!product.in_stock && (
                  <span className="mt-auto pt-1">
                    <Badge>{t("catalog.soldOut")}</Badge>
                  </span>
                )}
              </span>
            </Link>
          ))}
        </div>
        <MoreButton list={list} />
      </Screen>
    </>
  );
}
