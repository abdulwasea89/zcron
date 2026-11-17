import { useEffect } from "react";
import { router } from "expo-router";

import { useAssistantStore } from "@/stores/assistant-store";

/**
 * Deep link to the assistant. The chat lives in the root overlay (see
 * components/assistant/assistant-overlay.tsx), so this route opens it and
 * steps out of the way — back where you came from, or home if there's
 * nowhere to go back to.
 */
export default function AssistantRoute() {
  useEffect(() => {
    useAssistantStore.getState().openSheet();
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }, []);
  return null;
}
