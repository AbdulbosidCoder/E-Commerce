"use client";

import {
  ConfirmButton,
  Empty,
  InlineError,
  LoadError,
  Loading,
  MoreButton,
  OrderDetails,
  OrderRow,
  PageHeader,
  Screen,
  useApi,
  usePages,
  useT,
} from "@sanad/ui";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { api } from "@/lib/api";

export function OrdersScreen() {
  const { t } = useT();
  const list = usePages("orders", (page) => api.orders(page));
  return (
    <>
      <PageHeader title={t("nav.orders")} />
      <Screen>
        {list.loading && <Loading />}
        {!!list.error && <LoadError error={list.error} onRetry={list.reload} />}
        {!list.loading && !list.error && !list.items.length && <Empty text={t("orders.empty")} />}
        {list.items.map((order) => (
          <OrderRow key={order.id} order={order} Link={Link} />
        ))}
        <MoreButton list={list} />
      </Screen>
    </>
  );
}

export function OrderScreen() {
  const { t } = useT();
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const placed = useSearchParams().has("placed");
  const { data, error, loading, reload, setData } = useApi(`order-${id}`, () => api.order(id));
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<unknown>();

  async function cancel() {
    setBusy(true);
    setFailed(undefined);
    try {
      setData(await api.cancelOrder(Number(id)));
    } catch (e) {
      setFailed(e);
      reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title={data?.number ?? ""} onBack={() => router.push("/orders")} />
      <Screen>
        {loading && <Loading />}
        {!!error && <LoadError error={error} onRetry={reload} />}
        {data && (
          <>
            {placed && data.status === "new" && (
              <p role="status" className="rounded-xl bg-success-bg p-4 font-semibold text-success-fg">
                {t("order.placed")}
              </p>
            )}
            <OrderDetails order={data} />
            <InlineError error={failed} />
            {data.status === "new" && (
              <ConfirmButton disabled={busy} onConfirm={cancel}>
                {t("order.cancel")}
              </ConfirmButton>
            )}
          </>
        )}
      </Screen>
    </>
  );
}
