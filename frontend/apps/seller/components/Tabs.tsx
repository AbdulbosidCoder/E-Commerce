"use client";

import { TabBar, useT } from "@sanad/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function Tabs() {
  const path = usePathname();
  const { t } = useT();
  return (
    <TabBar
      Link={Link}
      label={t("common.menu")}
      tabs={[
        { href: "/", label: t("nav.home"), icon: "home", active: path === "/" },
        { href: "/products", label: t("seller.products"), icon: "products", active: path.startsWith("/products") },
        { href: "/orders", label: t("nav.orders"), icon: "orders", active: path.startsWith("/orders") },
        { href: "/categories", label: t("seller.categories"), icon: "categories", active: path === "/categories" },
      ]}
    />
  );
}
