"use client";

import { formatMoney } from "@sanad/i18n";
import {
  Card,
  Drawer,
  Empty,
  LanguageList,
  LoadError,
  Loading,
  LogoutButton,
  MenuList,
  OrderRow,
  PageHeader,
  Screen,
  ThemeToggle,
  useApi,
  UserCard,
  useT,
} from "@sanad/ui";
import Link from "next/link";
import { useEffect } from "react";

import { api, authApi } from "@/lib/api";

const REFRESH_MS = 30_000;

export function DashboardScreen() {
  const { locale, t } = useT();
  const summary = useApi("summary", api.summary);
  const orders = useApi("new-orders", () => api.orders({ status: "new" }));

  // Yangi buyurtma sahifani yangilamasdan ko'rinadi.
  const { reload: reloadSummary } = summary;
  const { reload: reloadOrders } = orders;
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.hidden) return;
      reloadSummary();
      reloadOrders();
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [reloadSummary, reloadOrders]);

  const s = summary.data;
  return (
    <>
      <PageHeader
        left={<SellerMenu />}
        title={t("seller.title")}
        right={<ThemeToggle locale={locale} />}
      />
      <Screen>
        {!!summary.error && !s && <LoadError error={summary.error} onRetry={reloadSummary} />}
        {s && (
          <div className="grid grid-cols-2 gap-3">
            <Stat wide label={t("seller.todayRevenue")} value={formatMoney(locale, s.today_revenue)} />
            <Stat label={t("seller.todayOrders")} value={s.today_orders} />
            <Stat label={t("seller.newOrders")} value={s.new_orders} />
            <Stat label={t("seller.activeProducts")} value={s.active_products} />
            <Stat label={t("seller.lowStock")} value={s.low_stock} />
          </div>
        )}
        <h2 className="pt-2 font-display text-lg font-bold">{t("seller.newOrders")}</h2>
        {orders.loading && <Loading />}
        {!!orders.error && !orders.data && <LoadError error={orders.error} onRetry={reloadOrders} />}
        {orders.data && !orders.data.results.length && <Empty text={t("seller.noNewOrders")} />}
        {orders.data?.results.map((order) => <OrderRow key={order.id} order={order} Link={Link} />)}
      </Screen>
    </>
  );
}

/** Do'kon ma'lumoti hozircha o'zgarmas: qaysi maydonlar saqlanishi hali hal qilinmagan. */
function SellerMenu() {
  const { t } = useT();
  const name = t("brand.name");
  return (
    <Drawer>
      <Card className="flex items-center gap-3 p-4">
        <span
          aria-hidden="true"
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-primary font-display text-2xl font-extrabold text-primary-fg"
        >
          {name[0]}
        </span>
        <div className="min-w-0">
          <p className="text-sm text-ink-muted">{t("seller.shopName")}</p>
          <p className="truncate font-display text-xl font-extrabold">{name}</p>
        </div>
      </Card>
      <UserCard />
      <MenuList Link={Link} items={[{ href: "/settings", label: t("menu.settings") }]} />
      <LanguageList />
      <LogoutButton api={authApi} />
    </Drawer>
  );
}

function Stat({ label, value, wide }: { label: string; value: string | number; wide?: boolean }) {
  return (
    <Card className={wide ? "col-span-2" : undefined}>
      <p className="text-sm text-ink-muted">{label}</p>
      <p className="font-display text-2xl font-extrabold tabular-nums">{value}</p>
    </Card>
  );
}
