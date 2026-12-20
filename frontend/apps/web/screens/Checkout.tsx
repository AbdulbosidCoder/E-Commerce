"use client";

import { newUuid } from "@sanad/api-client";
import { formatMoney } from "@sanad/i18n";
import {
  Button,
  Empty,
  InlineError,
  Input,
  LoadError,
  Loading,
  PageHeader,
  Screen,
  Textarea,
  useStore,
  useT,
  useUser,
} from "@sanad/ui";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { api } from "@/lib/api";
import { clearCart } from "@/lib/cart";
import { type Contact, contactStore } from "@/lib/contact";
import { useCart } from "@/lib/useCart";

const phoneOk = (phone: string) => /^(998)?\d{9}$/.test(phone.replace(/[\s()+-]/g, ""));

export function CheckoutScreen() {
  const { locale, t } = useT();
  const router = useRouter();
  const cart = useCart();
  const user = useUser();
  // Birinchi buyurtmada ism va raqam akkauntdan olinadi, ularni o'zgartirish mumkin.
  const contact = useStore(contactStore) ?? {
    name: user ? `${user.first_name} ${user.last_name}`.slice(0, 100) : "",
    phone: user?.phone ?? "",
    address: "",
  };
  const [comment, setComment] = useState("");
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  // Tugma qayta bosilsa ham kalit bir xil: ikkinchi buyurtma yaratilmaydi.
  const [key] = useState(newUuid);

  const set = (field: keyof Contact) => (e: { target: { value: string } }) =>
    contactStore.set({ ...contact, [field]: e.target.value });
  const errors = {
    name: contact.name.trim() ? undefined : t("form.required"),
    phone: phoneOk(contact.phone) ? undefined : t("checkout.phoneError"),
    address: contact.address.trim() ? undefined : t("form.required"),
  };

  async function submit() {
    setChecked(true);
    if (busy || errors.name || errors.phone || errors.address || !cart.ready) return;
    setBusy(true);
    setError(undefined);
    try {
      const order = await api.checkout(
        {
          ...contact,
          comment,
          items: cart.rows.map((r) => ({ variant_id: r.variant.id, quantity: r.quantity })),
          expected_total: cart.total,
        },
        key,
      );
      router.replace(`/orders/${order.id}?placed=1`);
      clearCart();
    } catch (e) {
      setError(e);
      // Narx yoki qoldiq o'zgargan bo'lishi mumkin: yangisini olamiz.
      cart.reload();
      setBusy(false);
    }
  }

  const bar = cart.rows.length > 0 && (
    <Button type="submit" form="checkout" className="w-full" disabled={busy || !cart.ready}>
      {busy ? t("common.loading") : t("checkout.submit", { total: formatMoney(locale, cart.total) })}
    </Button>
  );

  return (
    <>
      <PageHeader title={t("checkout.title")} onBack={() => router.push("/cart")} />
      <Screen bar={bar}>
        {cart.loading && <Loading />}
        {!!cart.error && <LoadError error={cart.error} onRetry={cart.reload} />}
        {cart.empty && !busy && <Empty text={t("cart.empty")} />}
        {cart.rows.length > 0 && (
          <form
            id="checkout"
            noValidate
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <Input
              label={t("checkout.name")}
              autoComplete="name"
              maxLength={100}
              value={contact.name}
              onChange={set("name")}
              error={checked ? errors.name : undefined}
            />
            <Input
              label={t("checkout.phone")}
              type="tel"
              autoComplete="tel"
              placeholder="+998 90 123 45 67"
              maxLength={20}
              value={contact.phone}
              onChange={set("phone")}
              error={checked ? errors.phone : undefined}
            />
            <Textarea
              label={t("checkout.address")}
              autoComplete="street-address"
              maxLength={300}
              value={contact.address}
              onChange={set("address")}
              error={checked ? errors.address : undefined}
            />
            <Textarea
              label={t("checkout.comment")}
              maxLength={500}
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
            <p className="text-sm text-ink-muted">{t("checkout.payNote")}</p>
            <InlineError error={cart.ready ? error : t("checkout.cartChanged")} />
          </form>
        )}
      </Screen>
    </>
  );
}
