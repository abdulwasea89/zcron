import { Platform } from "react-native";
import * as ImagePicker from "expo-image-picker";

import { createStorage } from "@/stores/storage";

/**
 * Android may kill the app while the camera or gallery is open (low memory,
 * and Expo Go is heavy). The OS restarts the app on Home and the picked photo
 * is held by the image picker until someone asks for it. This module asks for
 * it on startup and hands it to the upload screen, with the plan the member
 * had chosen before the picker opened.
 */

const storage = createStorage("pending-receipt");
const PLAN_KEY = "plan_id";

export type RecoveredReceipt = { asset: ImagePicker.ImagePickerAsset; planId: string | null };

let recovered: RecoveredReceipt | null = null;

/** Call right before launching the picker. */
export function rememberPickerPlan(planId: string | null) {
  try {
    if (planId) storage.setItem(PLAN_KEY, planId);
    else storage.removeItem(PLAN_KEY);
  } catch {}
}

/** Call once the picker returned normally — nothing to recover. */
export function forgetPickerPlan() {
  try { storage.removeItem(PLAN_KEY); } catch {}
}

/**
 * On Android, collects a photo picked just before the app was killed.
 * Returns true when one was found (call `takeRecoveredReceipt` to use it).
 */
export async function recoverPendingReceipt(): Promise<boolean> {
  if (Platform.OS !== "android") return false;
  let result: Awaited<ReturnType<typeof ImagePicker.getPendingResultAsync>>;
  try {
    result = await ImagePicker.getPendingResultAsync();
  } catch {
    return false;
  }
  let planId: string | null = null;
  try { planId = storage.getItem(PLAN_KEY); } catch {}
  forgetPickerPlan();
  if (!result || !("assets" in result) || result.canceled || !result.assets?.[0]) return false;
  recovered = { asset: result.assets[0], planId };
  return true;
}

/** The recovered photo, once; later calls return null. */
export function takeRecoveredReceipt(): RecoveredReceipt | null {
  const value = recovered;
  recovered = null;
  return value;
}
