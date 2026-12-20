"use client";

import { Empty, useT } from "@sanad/ui";

export default function NotFound() {
  const { t } = useT();
  return <Empty text={t("error.notFound")} />;
}
