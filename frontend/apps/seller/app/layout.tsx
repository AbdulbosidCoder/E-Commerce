import "@sanad/ui/fonts.css";
import "./globals.css";

import { DEFAULT_LOCALE } from "@sanad/i18n";
import { themes, themeInitScript } from "@sanad/ui";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { Gate } from "@/components/Gate";
import { Tabs } from "@/components/Tabs";

export const metadata: Metadata = {
  title: "Sanad — sotuvchi",
  // iPhone "Bosh ekranga qo'shish" qilinganda alohida ilova kabi ochiladi.
  appleWebApp: { capable: true, title: "Sanad — sotuvchi", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Ekran chetlarigacha (notch, pastki chiziq) to'liq joy beradi.
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // suppressHydrationWarning: the inline script sets data-theme before React hydrates.
    <html lang={DEFAULT_LOCALE} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        {/* `viewport.themeColor` emas: Next.js uni har sahifada qayta yozib, tanlangan mavzu rangini o'chiradi. */}
        <meta name="theme-color" media="(prefers-color-scheme: light)" content={themes.light.bg} />
        <meta name="theme-color" media="(prefers-color-scheme: dark)" content={themes.dark.bg} />
      </head>
      <body>
        <Gate>
          {children}
          <Tabs />
        </Gate>
      </body>
    </html>
  );
}
