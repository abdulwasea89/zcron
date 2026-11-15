import React from "react";
import { AppScreen } from "@/components/app-screen";
import { ReceiptReviewQueue } from "@/components/receipt-review";

/** Front desk: review member-uploaded receipts (approve / reject / ask for info). */
export default function Screen_receipts() {
  return (
    <AppScreen title="Receipts" subtitle="Verify cash and transfer payments">
      <ReceiptReviewQueue />
    </AppScreen>
  );
}
