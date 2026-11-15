/**
 * Web stand-in for `@stripe/stripe-react-native`, which only ships native
 * modules. The web build exists for previews; in-app card payment is a phone
 * feature, so every call here reports that clearly instead of crashing.
 */
import React from "react";

const unavailable = { error: { code: "Failed", message: "Card payment is available in the mobile app." } };

export function StripeProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export async function initStripe() {}

export function useStripe() {
  return {
    initPaymentSheet: async () => unavailable,
    presentPaymentSheet: async () => unavailable,
  };
}
