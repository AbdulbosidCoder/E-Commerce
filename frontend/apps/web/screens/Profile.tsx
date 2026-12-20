"use client";

import {
  Card,
  Icon,
  LanguagePicker,
  LogoutButton,
  PageHeader,
  Screen,
  ThemeToggle,
  UserCard,
  useT,
} from "@sanad/ui";
import Link from "next/link";

import { authApi } from "@/lib/api";

export function ProfileScreen() {
  const { locale, t } = useT();
  return (
    <>
      <PageHeader
        title={t("nav.profile")}
        right={
          <Link
            href="/menu"
            aria-label={t("menu.open")}
            className="-mr-2.5 flex h-11 w-11 items-center justify-center rounded-md text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
          >
            <Icon name="menu" />
          </Link>
        }
      />
      <Screen>
        <UserCard />
        <Card className="flex flex-col gap-3">
          <h2 className="font-semibold">{t("common.language")}</h2>
          <LanguagePicker />
        </Card>
        <Card className="flex items-center justify-between gap-3">
          <h2 className="font-semibold">{t("theme.toggle")}</h2>
          <ThemeToggle locale={locale} />
        </Card>
        <p className="px-1 text-sm text-ink-muted">{t("profile.deviceNote")}</p>
        <LogoutButton api={authApi} />
      </Screen>
    </>
  );
}
