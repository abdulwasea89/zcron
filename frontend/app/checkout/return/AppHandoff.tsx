"use client";

import { useEffect } from "react";

/** Opens the mobile app with the checkout result, with a manual fallback. */
export function AppHandoff({ appUrl, success }: { appUrl: string; success: boolean }) {
  useEffect(() => {
    window.location.href = appUrl;
  }, [appUrl]);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-6 py-12 text-foreground">
      <section className="w-full max-w-sm text-center">
        <h1 className="text-xl font-semibold tracking-tight">
          {success ? "Payment received" : "Payment not completed"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {success
            ? "Return to the app to finish setting up your gym."
            : "No charge was made. Return to the app to try again."}
        </p>
        <a
          href={appUrl}
          className="mt-6 inline-flex h-11 items-center justify-center rounded-full bg-brand px-6 text-sm font-medium text-brand-foreground"
        >
          Open the app
        </a>
      </section>
    </main>
  );
}
