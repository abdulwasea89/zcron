import type { Metadata } from "next";
import { AppHandoff } from "./AppHandoff";

export const metadata: Metadata = {
  title: "Returning to the app",
  robots: { index: false, follow: false },
};

/**
 * Where the hosted checkout sends owners who started paying in the mobile app.
 *
 * It only relays the result to the app's URL scheme. Payment is confirmed by
 * the app asking the API to verify the payment with the provider, so a visitor who
 * opens this page by hand cannot mark anything as paid.
 */
export default async function CheckoutReturnPage({
  searchParams,
}: {
  searchParams: Promise<{ result?: string; session_id?: string }>;
}) {
  const params = await searchParams;
  const result = params.result === "success" ? "success" : "cancelled";
  // Safepay tracker IDs contain hyphens, and Safepay may append its own query.
  const reference = (params.session_id ?? "").split("?")[0];
  const sessionId = /^[A-Za-z0-9_-]{8,255}$/.test(reference) ? reference : "";
  const query = new URLSearchParams({ result, ...(sessionId ? { session_id: sessionId } : {}) });
  return <AppHandoff appUrl={`mobileapp://checkout-return?${query}`} success={result === "success"} />;
}
