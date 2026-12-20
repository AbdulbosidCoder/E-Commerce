"use client";

import { TabBar, useStore, useT } from "@sanad/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cartStore } from "@/lib/cart";

export function Tabs() {
  const path = usePathname();
  const { t } = useT();
  const count = useStore(cartStore).reduce((sum, line) => sum + line.quantity, 0);
  return (
    <TabBar
      Link={Link}
      label={t("common.menu")}
      tabs={[
        { href: "/", label: t("nav.home"), icon: "home", active: path === "/" || path.startsWith("/product") },
        {
          href: "/cart",
          label: t("nav.cart"),
          icon: "cart",
          active: path === "/cart" || path === "/checkout",
          badge: count,
        },
        { href: "/orders", label: t("nav.orders"), icon: "orders", active: path.startsWith("/orders") },
        { href: "/profile", label: t("nav.profile"), icon: "profile", active: /^\/(profile|menu|settings|info)/.test(path) },
      ]}
    />
  );
}
