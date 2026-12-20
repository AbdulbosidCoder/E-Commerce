"use client";

/** Buyurtma ko'rinishi: xaridor ham, sotuvchi ham shularni ishlatadi. */
import { formatDate } from "@sanad/i18n";
import type { ElementType } from "react";

import { useT } from "../hooks";
import { Badge } from "./Badge";
import { Card } from "./Card";
import { Photo, Price } from "./mobile";

type Status = "new" | "confirmed" | "shipped" | "delivered" | "cancelled";

interface OrderView {
  id: number;
  number: string;
  status: Status;
  total: number;
  name: string;
  phone: string;
  address: string;
  comment: string;
  created_at: string;
  items: {
    id: number;
    title: string;
    size: string;
    color: string;
    price: number;
    quantity: number;
    thumb: string | null;
  }[];
}

const TONES = {
  new: "warning",
  confirmed: "success",
  shipped: "success",
  delivered: "neutral",
  cancelled: "danger",
} as const;

export function OrderBadge({ status }: { status: Status }) {
  const { t } = useT();
  return <Badge tone={TONES[status]}>{t(`order.status.${status}`)}</Badge>;
}

export function OrderRow({ order, Link }: { order: OrderView; Link: ElementType }) {
  return (
    <Link href={`/orders/${order.id}`} className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-4">
      <span className="flex items-center justify-between gap-2">
        <b>{order.number}</b>
        <OrderBadge status={order.status} />
      </span>
      <span className="truncate text-sm text-ink-muted">
        {order.items.map((item) => `${item.title} × ${item.quantity}`).join(", ")}
      </span>
      <span className="flex items-center justify-between gap-2">
        <Price amount={order.total} />
        <span className="text-sm text-ink-muted">{formatDate(order.created_at)}</span>
      </span>
    </Link>
  );
}

export function OrderDetails({ order }: { order: OrderView }) {
  const { t } = useT();
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <OrderBadge status={order.status} />
        <span className="text-sm text-ink-muted">{formatDate(order.created_at)}</span>
      </div>
      <Card className="flex flex-col gap-4">
        {order.items.map((item) => (
          <div key={item.id} className="flex gap-3">
            <Photo src={item.thumb} alt="" className="h-16 w-16 shrink-0 rounded-md" />
            <div className="min-w-0 flex-1">
              <p className="break-words font-semibold">{item.title}</p>
              <p className="text-sm text-ink-muted">
                {[item.size, item.color, `${item.quantity} ×`].filter(Boolean).join(" · ")}
              </p>
              <Price amount={item.price} />
            </div>
          </div>
        ))}
        <div className="flex items-center justify-between border-t border-line pt-4">
          <span className="text-ink-muted">{t("cart.total")}</span>
          <Price large amount={order.total} />
        </div>
      </Card>
      <Card className="flex flex-col gap-1 break-words">
        <p className="font-semibold">{order.name}</p>
        <a href={`tel:${order.phone}`} className="flex min-h-[44px] items-center text-link">
          {order.phone}
        </a>
        <p>{order.address}</p>
        {order.comment && <p className="text-ink-muted">{order.comment}</p>}
      </Card>
    </>
  );
}
