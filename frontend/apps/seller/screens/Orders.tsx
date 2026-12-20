"use client";

import type { OrderStatus } from "@sanad/api-client";
import {
  Button,
  Chips,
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
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";

import { api } from "@/lib/api";

const STATUSES: OrderStatus[] = ["new", "confirmed", "shipped", "delivered", "cancelled"];
const NEXT: Partial<Record<OrderStatus, "confirmed" | "shipped" | "delivered">> = {
  new: "confirmed",
  confirmed: "shipped",
  shipped: "delivered",
};

export function OrdersScreen() {
  const { t } = useT();
  const [status, setStatus] = useState<OrderStatus | "">("");
  const list = usePages(`orders-${status}`, (page) => api.orders({ status, page }));
  return (
    <>
      <PageHeader title={t("nav.orders")} />
      <Screen>
        <Chips
          label={t("seller.status")}
          value={status}
          onChange={setStatus}
          options={[
            { value: "", label: t("common.all") },
            ...STATUSES.map((value) => ({ value, label: t(`order.status.${value}`) })),
          ]}
        />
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
  const { data, error, loading, reload, setData } = useApi(`order-${id}`, () => api.order(id));
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<unknown>();

  async function change(status: OrderStatus) {
    setBusy(true);
    setFailed(undefined);
    try {
      setData(await api.setOrderStatus(Number(id), status));
    } catch (e) {
      setFailed(e);
      // Xaridor shu payt bekor qilgan bo'lishi mumkin.
      reload();
    } finally {
      setBusy(false);
    }
  }

  const next = data && NEXT[data.status];
  return (
    <>
      <PageHeader title={data?.number ?? ""} onBack={() => router.push("/orders")} />
      <Screen
        bar={
          next && (
            <Button className="w-full" disabled={busy} onClick={() => change(next)}>
              {t(`order.action.${next}`)}
            </Button>
          )
        }
      >
        {loading && <Loading />}
        {!!error && <LoadError error={error} onRetry={reload} />}
        {data && (
          <>
            <OrderDetails order={data} />
            <InlineError error={failed} />
            {(data.status === "new" || data.status === "confirmed") && (
              <ConfirmButton disabled={busy} onConfirm={() => change("cancelled")}>
                {t("order.cancel")}
              </ConfirmButton>
            )}
          </>
        )}
      </Screen>
    </>
  );
}
