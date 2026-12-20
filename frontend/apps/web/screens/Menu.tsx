"use client";

import { Empty, MenuList, PageHeader, Screen, useT } from "@sanad/ui";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

const INFO_PAGES = ["support", "terms", "privacy"] as const;

export function MenuScreen() {
  const { t } = useT();
  const router = useRouter();
  return (
    <>
      <PageHeader title={t("menu.title")} onBack={() => router.push("/profile")} />
      <Screen>
        <MenuList
          Link={Link}
          items={[
            { href: "/settings", label: t("menu.settings") },
            ...INFO_PAGES.map((page) => ({ href: `/info/${page}`, label: t(`menu.${page}`) })),
          ]}
        />
        <p className="px-1 text-sm text-ink-muted">{t("profile.deviceNote")}</p>
      </Screen>
    </>
  );
}

/** Matnlari hali yozilmagan sahifalar: tayyor bo'lganda shu yerga qo'yiladi. */
export function InfoScreen() {
  const { t } = useT();
  const router = useRouter();
  const { page } = useParams<{ page: string }>();
  const known = INFO_PAGES.find((name) => name === page);
  return (
    <>
      <PageHeader title={known ? t(`menu.${known}`) : ""} onBack={() => router.push("/menu")} />
      <Screen>
        <Empty text={t(known ? "menu.soon" : "error.notFound")} />
      </Screen>
    </>
  );
}
