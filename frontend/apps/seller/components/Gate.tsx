"use client";

import { AuthGate } from "@sanad/ui";
import type { ReactNode } from "react";

import { authApi } from "@/lib/api";

export function Gate({ children }: { children: ReactNode }) {
  return (
    <AuthGate api={authApi} seller>
      {children}
    </AuthGate>
  );
}
