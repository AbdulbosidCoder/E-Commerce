"use client";

import { AuthGate } from "@sanad/ui";
import type { ReactNode } from "react";

import { authApi } from "@/lib/api";
import { useDeviceOwner } from "@/lib/owner";

export function Gate({ children }: { children: ReactNode }) {
  useDeviceOwner();
  return (
    <AuthGate api={authApi}>
      {children}
    </AuthGate>
  );
}
