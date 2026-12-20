"use client";

import type { Category } from "@sanad/api-client";
import {
  Button,
  Card,
  ConfirmButton,
  Empty,
  InlineError,
  Input,
  LoadError,
  Loading,
  PageHeader,
  Screen,
  useApi,
  useT,
} from "@sanad/ui";
import { useState } from "react";

import { api } from "@/lib/api";

export function CategoriesScreen() {
  const { t } = useT();
  const { data, error, loading, reload } = useApi("categories", api.categories);
  const [editing, setEditing] = useState<number | "new">();
  const done = () => {
    setEditing(undefined);
    reload();
  };

  return (
    <>
      <PageHeader title={t("seller.categories")} />
      <Screen>
        {loading && <Loading />}
        {!!error && <LoadError error={error} onRetry={reload} />}
        {data && !data.length && editing !== "new" && <Empty text={t("seller.categoriesEmpty")} />}
        {data?.map((category) =>
          editing === category.id ? (
            <CategoryForm key={category.id} category={category} all={data} onDone={done} />
          ) : (
            <button
              key={category.id}
              type="button"
              onClick={() => setEditing(category.id)}
              className="flex min-h-[56px] items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 text-left"
            >
              <span className="min-w-0 truncate font-semibold">{category.name}</span>
              <span className="shrink-0 text-sm font-semibold text-link">{t("common.edit")}</span>
            </button>
          ),
        )}
        {data && editing === "new" && <CategoryForm all={data} onDone={done} />}
        {data && editing !== "new" && <Button onClick={() => setEditing("new")}>{t("seller.addCategory")}</Button>}
      </Screen>
    </>
  );
}

function CategoryForm({ category, all, onDone }: { category?: Category; all: Category[]; onDone: () => void }) {
  const { t } = useT();
  const [name, setName] = useState(category?.name ?? "");
  const [ru, setRu] = useState(category?.name_ru ?? "");
  const [en, setEn] = useState(category?.name_en ?? "");
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();

  const taken = all.some((c) => c.id !== category?.id && c.name === name.trim());
  const nameError = !name.trim() ? t("form.required") : taken ? t("seller.categoryExists") : undefined;

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(undefined);
    try {
      await action();
      onDone();
    } catch (e) {
      setError(e);
      setBusy(false);
    }
  }

  return (
    <Card>
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          setChecked(true);
          if (nameError || busy) return;
          const body = { name: name.trim(), name_ru: ru.trim(), name_en: en.trim() };
          const position = Math.max(-1, ...all.map((c) => c.position)) + 1;
          void run(() =>
            category ? api.updateCategory(category.id, body) : api.addCategory({ ...body, position }),
          );
        }}
      >
        <Input
          autoFocus
          label={t("seller.category.uz")}
          maxLength={80}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={checked ? nameError : undefined}
        />
        <Input label={t("seller.category.ru")} maxLength={80} value={ru} onChange={(e) => setRu(e.target.value)} />
        <Input label={t("seller.category.en")} maxLength={80} value={en} onChange={(e) => setEn(e.target.value)} />
        <InlineError error={error} />
        <div className="flex gap-2">
          <Button type="submit" className="flex-1" disabled={busy}>
            {t("common.save")}
          </Button>
          <Button variant="soft" onClick={onDone}>
            {t("common.close")}
          </Button>
        </div>
        {category && (
          <ConfirmButton disabled={busy} onConfirm={() => run(() => api.deleteCategory(category.id))}>
            {t("common.delete")}
          </ConfirmButton>
        )}
      </form>
    </Card>
  );
}
