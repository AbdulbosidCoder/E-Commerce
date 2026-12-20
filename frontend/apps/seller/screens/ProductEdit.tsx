"use client";

import type { Category, Product, ProductInput } from "@sanad/api-client";
import {
  Badge,
  Button,
  Card,
  categoryName,
  ConfirmButton,
  Empty,
  InlineError,
  Input,
  LoadError,
  Loading,
  NumberInput,
  PageHeader,
  Photo,
  Screen,
  Select,
  Textarea,
  useApi,
  useT,
} from "@sanad/ui";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { type ChangeEvent, useState } from "react";

import { api } from "@/lib/api";

import { STATUS_TONES } from "./Products";

const MAX_IMAGES = 10;

export function ProductEditScreen() {
  const { t } = useT();
  const router = useRouter();
  const { id } = useParams<{ id?: string }>();
  const categories = useApi("categories", api.categories);
  const product = useApi(id ? `product-${id}` : null, () => api.product(id!));
  // Saqlangandan keyin forma serverdagi yangi qiymatlar bilan qayta ochiladi.
  const [saves, setSaves] = useState(0);
  const back = () => router.push("/products");

  const error = categories.error ?? product.error;
  const ready = categories.data && (!id || product.data);
  return (
    <>
      <PageHeader title={id ? (product.data?.title ?? "") : t("seller.newProduct")} onBack={back} />
      {!ready && (
        <Screen>
          {error ? (
            <LoadError
              error={error}
              onRetry={() => {
                categories.reload();
                product.reload();
              }}
            />
          ) : (
            <Loading />
          )}
        </Screen>
      )}
      {ready && !categories.data!.length && (
        <Screen>
          <Empty text={t("seller.needCategory")}>
            <Link href="/categories" className="flex h-12 items-center font-semibold text-link">
              {t("seller.categories")}
            </Link>
          </Empty>
        </Screen>
      )}
      {ready && !!categories.data!.length && (
        <ProductForm
          key={`${id}-${saves}`}
          product={product.data}
          categories={categories.data!}
          justSaved={saves > 0}
          onSaved={(saved) => {
            if (!id) return router.replace(`/products/${saved.id}`);
            product.setData(saved);
            setSaves((n) => n + 1);
          }}
        >
          {product.data ? (
            <>
              <Photos product={product.data} onChange={product.setData} />
              <StatusActions product={product.data} onChange={product.setData} onDeleted={back} />
            </>
          ) : (
            <p className="text-sm text-ink-muted">{t("seller.photosAfterSave")}</p>
          )}
        </ProductForm>
      )}
    </>
  );
}

// ---------- Forma

interface Row {
  key: number;
  id?: number;
  size: string;
  color: string;
  price: string;
  oldPrice: string;
  stock: string;
  /** Forma ochilgandagi qoldiq: o'zgarmasa serverga yuborilmaydi. */
  stockWas?: string;
}

let rowKey = 0;
const emptyRow = (like?: Row): Row => ({
  key: ++rowKey,
  size: "",
  color: like?.color ?? "",
  price: like?.price ?? "",
  oldPrice: like?.oldPrice ?? "",
  stock: "",
});

function toRows(product?: Product): Row[] {
  if (!product) return [emptyRow()];
  return product.variants.map((v) => ({
    key: ++rowKey,
    id: v.id,
    size: v.size,
    color: v.color,
    price: String(v.price),
    oldPrice: v.old_price ? String(v.old_price) : "",
    stock: String(v.stock),
    stockWas: String(v.stock),
  }));
}

function ProductForm({
  product,
  categories,
  justSaved,
  onSaved,
  children,
}: {
  product?: Product;
  categories: Category[];
  justSaved: boolean;
  onSaved: (product: Product) => void;
  children: React.ReactNode;
}) {
  const { locale, t } = useT();
  const [title, setTitle] = useState(product?.title ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [category, setCategory] = useState(product?.category ?? categories[0]!.id);
  const [rows, setRows] = useState<Row[]>(() => toRows(product));
  const [checked, setChecked] = useState(false);
  const [saved, setSaved] = useState(justSaved);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();

  const change = (key: number, patch: Partial<Row>) => {
    setSaved(false);
    setRows((all) => all.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  };
  const pairs = rows.map((r) => `${r.size.trim().toLowerCase()}|${r.color.trim().toLowerCase()}`);
  const duplicate = new Set(pairs).size !== pairs.length;
  const priceError = (row: Row) => (Number(row.price) > 0 ? undefined : t("form.required"));
  const oldPriceError = (row: Row) =>
    Number(row.oldPrice) && Number(row.oldPrice) <= Number(row.price) ? t("seller.oldPriceError") : undefined;

  async function save() {
    setChecked(true);
    setSaved(false);
    if (busy || !title.trim() || duplicate || rows.some((r) => priceError(r) || oldPriceError(r))) return;
    const body: ProductInput = {
      title: title.trim(),
      description: description.trim(),
      category,
      variants: rows.map((r) => ({
        ...(r.id ? { id: r.id } : {}),
        size: r.size.trim(),
        color: r.color.trim(),
        price: Number(r.price),
        old_price: Number(r.oldPrice) || null,
        ...(r.stock === r.stockWas ? {} : { stock: Number(r.stock) }),
      })),
    };
    setBusy(true);
    setError(undefined);
    try {
      onSaved(product ? await api.updateProduct(product.id, body) : await api.createProduct(body));
    } catch (e) {
      setError(e);
      setBusy(false);
    }
  }

  return (
    <Screen
      bar={
        <Button className="w-full" disabled={busy} onClick={save}>
          {busy ? t("common.loading") : saved ? t("common.saved") : t("common.save")}
        </Button>
      }
    >
      <Card className="flex flex-col gap-4">
        <Input
          label={t("seller.field.title")}
          maxLength={200}
          value={title}
          onChange={(e) => {
            setSaved(false);
            setTitle(e.target.value);
          }}
          error={checked && !title.trim() ? t("form.required") : undefined}
        />
        <Select
          label={t("seller.field.category")}
          value={category}
          onChange={(e) => {
            setSaved(false);
            setCategory(Number(e.target.value));
          }}
        >
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {categoryName(locale, c)}
            </option>
          ))}
        </Select>
        <Textarea
          label={t("product.description")}
          maxLength={5000}
          rows={4}
          value={description}
          onChange={(e) => {
            setSaved(false);
            setDescription(e.target.value);
          }}
        />
      </Card>

      <h2 className="font-display text-lg font-bold">{t("seller.variants")}</h2>
      {rows.map((row) => (
        <Card key={row.key} className="grid grid-cols-2 gap-3">
          <Input
            label={t("product.size")}
            maxLength={40}
            value={row.size}
            onChange={(e) => change(row.key, { size: e.target.value })}
          />
          <Input
            label={t("product.color")}
            maxLength={40}
            value={row.color}
            onChange={(e) => change(row.key, { color: e.target.value })}
          />
          <NumberInput
            label={t("seller.field.price")}
            value={row.price}
            onChange={(price) => change(row.key, { price })}
            error={checked ? priceError(row) : undefined}
          />
          <NumberInput
            label={t("seller.field.oldPrice")}
            value={row.oldPrice}
            onChange={(oldPrice) => change(row.key, { oldPrice })}
            error={checked ? oldPriceError(row) : undefined}
          />
          <NumberInput
            label={t("seller.field.stock")}
            value={row.stock}
            placeholder="0"
            onChange={(stock) => change(row.key, { stock: stock.slice(0, 6) })}
          />
          {rows.length > 1 && (
            <ConfirmButton
              className="self-end"
              onConfirm={() => {
                setSaved(false);
                setRows((all) => all.filter((r) => r.key !== row.key));
              }}
            >
              {t("common.delete")}
            </ConfirmButton>
          )}
        </Card>
      ))}
      <Button variant="soft" onClick={() => setRows((all) => [...all, emptyRow(all.at(-1))])}>
        {t("seller.addVariant")}
      </Button>
      <InlineError error={checked && duplicate ? t("seller.duplicateVariant") : error} />
      {children}
    </Screen>
  );
}

// ---------- Rasmlar

function Photos({ product, onChange }: { product: Product; onChange: (product: Product) => void }) {
  const { t } = useT();
  const [progress, setProgress] = useState<{ done: number; total: number }>();
  const [error, setError] = useState<unknown>();
  const busy = progress !== undefined;
  const left = MAX_IMAGES - product.images.length;

  /** Rasmlar bittadan yuboriladi: sekin internetda ham yuklanganlari saqlanib qoladi. */
  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])];
    event.target.value = "";
    if (!files.length) return;
    setError(files.length > left ? t("problem.TOO_MANY_IMAGES") : undefined);
    const chosen = files.slice(0, left);
    try {
      for (const [done, file] of chosen.entries()) {
        setProgress({ done: done + 1, total: chosen.length });
        onChange(await api.addImage(product.id, file));
      }
    } catch (e) {
      setError(e);
    } finally {
      setProgress(undefined);
    }
  }

  async function run(action: () => Promise<unknown>) {
    setError(undefined);
    setProgress({ done: 1, total: 1 });
    try {
      await action();
      onChange(await api.product(product.id));
    } catch (e) {
      setError(e);
    } finally {
      setProgress(undefined);
    }
  }

  return (
    <Card className="flex flex-col gap-3">
      <h2 className="font-semibold">
        {t("product.photos")} ({product.images.length}/{MAX_IMAGES})
      </h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {product.images.map((image, i) => (
          <div key={image.id} className="flex flex-col gap-2">
            <Photo src={image.thumb} alt={`${product.title} ${i + 1}`} className="aspect-square w-full rounded-md" />
            {i === 0 ? (
              <span className="flex h-11 items-center justify-center text-sm font-semibold text-link">
                {t("seller.mainPhoto")}
              </span>
            ) : (
              <Button
                variant="soft"
                className="h-11 px-2 text-sm"
                disabled={busy}
                onClick={() => run(() => api.makeMainImage(image.id))}
              >
                {t("seller.makeMain")}
              </Button>
            )}
            <ConfirmButton
              className="h-11 px-2 text-sm"
              disabled={busy}
              onConfirm={() => run(() => api.deleteImage(image.id))}
            >
              {t("common.delete")}
            </ConfirmButton>
          </div>
        ))}
      </div>
      <InlineError error={error} />
      {left > 0 && (
        <label
          className={`flex h-12 items-center justify-center rounded-md border-[1.5px] border-dashed border-primary font-semibold text-primary focus-within:outline focus-within:outline-2 focus-within:outline-focus ${busy ? "opacity-60" : "cursor-pointer"}`}
        >
          {progress ? t("seller.uploading", progress) : t("seller.addPhotos")}
          {/* Faqat shu turlar so'ralsa, iPhone HEIC rasmni o'zi JPG qilib beradi. */}
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={busy}
            onChange={upload}
          />
        </label>
      )}
    </Card>
  );
}

// ---------- Sotuvga chiqarish, arxiv, o'chirish

function StatusActions({
  product,
  onChange,
  onDeleted,
}: {
  product: Product;
  onChange: (product: Product) => void;
  onDeleted: () => void;
}) {
  const { t } = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(undefined);
    try {
      await action();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  const active = product.status === "active";
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">{t("seller.status")}</h2>
        <Badge tone={STATUS_TONES[product.status]}>{t(`product.status.${product.status}`)}</Badge>
      </div>
      <InlineError error={error} />
      <Button
        variant={active ? "secondary" : "accent"}
        disabled={busy}
        onClick={() =>
          run(async () => onChange(await api.setProductStatus(product.id, active ? "archived" : "active")))
        }
      >
        {active ? t("seller.archive") : t("seller.publish")}
      </Button>
      <ConfirmButton
        disabled={busy}
        onConfirm={() =>
          run(async () => {
            await api.deleteProduct(product.id);
            onDeleted();
          })
        }
      >
        {t("seller.deleteProduct")}
      </ConfirmButton>
    </Card>
  );
}
