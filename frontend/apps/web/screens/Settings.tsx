"use client";

import { SettingsScreen as Settings } from "@sanad/ui";
import { useRouter } from "next/navigation";

export function SettingsScreen() {
  const router = useRouter();
  return <Settings onBack={() => router.push("/menu")} />;
}
