import React from "react";
import { AppScreen } from "@/components/app-screen";
import { ReceiptReviewQueue } from "@/components/receipt-review";

/** Owners and managers: the same receipt queue, reached from home and Approvals. */
export default function ReceiptsReviewScreen() {
  return (
    <AppScreen title="Receipts" subtitle="Verify cash and transfer payments" showBackButton>
      <ReceiptReviewQueue />
    </AppScreen>
  );
}
