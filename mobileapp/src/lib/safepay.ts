import * as WebBrowser from "expo-web-browser";

/** Where the web /checkout/return page hands control back (app.json "scheme"). */
const CHECKOUT_RETURN = "mobileapp://checkout-return";

export type SafepayCheckout = { checkout_url: string | null; payment_id: string };

/**
 * Open Safepay's page, then ask our server what happened. The app never decides
 * that something was paid: only `confirm` (which asks Safepay) can say so.
 * Closing the browser early is handled the same way.
 */
export async function payWithSafepay<T extends { status: string }>(
  checkout: SafepayCheckout,
  confirm: () => Promise<T>,
): Promise<{ result: T; cancelled: boolean }> {
  let cancelled = false;
  // No address means it was already paid: go straight to the check.
  if (checkout.checkout_url) {
    const browser = await WebBrowser.openAuthSessionAsync(checkout.checkout_url, CHECKOUT_RETURN);
    cancelled = browser.type === "success" && browser.url.includes("result=cancelled");
  }
  let result = await confirm();
  for (let attempt = 0; !cancelled && result.status === "pending" && attempt < 4; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 2500));
    result = await confirm();
  }
  return { result, cancelled };
}
