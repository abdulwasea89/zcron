import { BetaNotice } from "@/components/BetaNotice";
import { betaFeatureFor } from "@/lib/beta";

// Beta, not published yet: the page is kept in the codebase but not served.
export default function BetaLayout() {
  return <BetaNotice feature={betaFeatureFor("/app/onboarding")!} />;
}
