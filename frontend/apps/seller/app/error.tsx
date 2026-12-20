"use client";

import { ErrorNotice, useT } from "@sanad/ui";

/** Any unexpected rendering error lands here and shows its digest for bug reports. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { locale } = useT();
  return (
    <main className="mx-auto max-w-xl p-6">
      <ErrorNotice
        locale={locale}
        error={{ code: "FRONTEND.RENDER_ERROR", requestId: error.digest }}
        onRetry={reset}
      />
    </main>
  );
}
