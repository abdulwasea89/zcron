import type { Metadata } from "next";
import { AppHandoff } from "./AppHandoff";

export const metadata: Metadata = {
  title: "Returning to the app",
  robots: { index: false, follow: false },
};

/**
 * Where Stripe Checkout sends owners who started paying in the mobile app.
 *
 * It only relays the result to the app's URL scheme. Payment is confirmed by
 * the app asking the API to verify the session with Stripe, so a visitor who
 * opens this page by hand cannot mark anything as paid.
 */
export default async function CheckoutReturnPage({
  searchParams,
}: {
  searchParams: Promise<{ result?: string; session_id?: string }>;
}) {
  const params = await searchParams;
  const result = params.result === "success" ? "success" : "cancelled";
  const sessionId = /^[A-Za-z0-9_]{8,255}$/.test(params.session_id ?? "") ? params.session_id! : "";
  const query = new URLSearchParams({ result, ...(sessionId ? { session_id: sessionId } : {}) });
  return <AppHandoff appUrl={`mobileapp://checkout-return?${query}`} success={result === "success"} />;
}
