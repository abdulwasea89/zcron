export type SafepayCheckout = { checkout_url: string | null; payment_id: string };

/*
 * Safepay's page opens inside the app (SafepayCheckoutHost, a WebView), not in
 * the browser. The server sends Safepay back to `<web app>/checkout/return?
 * provider=safepay&result=…`; the WebView stops there and hands us that address.
 */
type Listener = (url: string | null) => void;
let listener: Listener | null = null;
let pending: ((returnUrl: string | null) => void) | null = null;

export function subscribeCheckout(fn: Listener): () => void {
  listener = fn;
  return () => { if (listener === fn) listener = null; };
}

/** True for our return address (web page or the app's own scheme). */
export function isCheckoutReturn(url: string): boolean {
  return url.startsWith("mobileapp://checkout-return") || /\/checkout\/return(\?|$)/.test(url);
}

/** Close the sheet; `returnUrl` is null when the member closed it themselves. */
export function closeCheckout(returnUrl: string | null): void {
  const done = pending;
  pending = null;
  listener?.(null);
  done?.(returnUrl);
}

function openCheckout(url: string): Promise<string | null> {
  if (!listener) return Promise.reject(new Error("Payment screen is not ready. Try again."));
  closeCheckout(null);
  return new Promise((resolve) => { pending = resolve; listener?.(url); });
}

/**
 * Show Safepay's page in the app, then ask our server what happened. The app
 * never decides that something was paid: only `confirm` (which asks Safepay)
 * can say so. Closing the sheet early is handled the same way.
 */
export async function payWithSafepay<T extends { status: string }>(
  checkout: SafepayCheckout,
  confirm: () => Promise<T>,
): Promise<{ result: T; cancelled: boolean }> {
  let cancelled = false;
  // No address means it was already paid: go straight to the check.
  if (checkout.checkout_url) {
    const returned = await openCheckout(checkout.checkout_url);
    cancelled = returned?.includes("result=cancelled") ?? false;
  }
  let result = await confirm();
  for (let attempt = 0; !cancelled && result.status === "pending" && attempt < 4; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 2500));
    result = await confirm();
  }
  return { result, cancelled };
}
