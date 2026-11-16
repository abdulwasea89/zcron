import { useEffect } from "react";
import { Keyboard, Platform } from "react-native";
import { Easing, useAnimatedKeyboard, useSharedValue, type SharedValue } from "react-native-reanimated";
import { withTiming } from "react-native-reanimated";

/**
 * The keyboard's current height as a UI-thread value, for views that must
 * ride on top of it (the assistant's input bar).
 *
 * Expo apps are edge-to-edge on Android, so the window no longer resizes for
 * the keyboard — anything pinned to the bottom stays underneath it unless it
 * moves itself.
 *
 * - Android: Reanimated tracks the IME inset frame by frame, so the view
 *   moves in lockstep with the keyboard.
 * - iOS: the `keyboardWill*` events carry the keyboard's own duration; we
 *   animate with it so both arrive together. (Reanimated's keyboard hook is
 *   deprecated in 4.x over iOS 26 bugs, so it's only used on Android.)
 * - Web: no on-screen keyboard to avoid; always 0.
 *
 * Mount it only while it's needed: on Android the hook takes over keyboard
 * insets for the whole app while any component using it is mounted.
 */
function useAndroidKeyboardHeight(): SharedValue<number> {
  return useAnimatedKeyboard({ isStatusBarTranslucentAndroid: true, isNavigationBarTranslucentAndroid: true }).height;
}

/** Close to UIKit's keyboard curve. */
const IOS_KEYBOARD = Easing.bezier(0.17, 0.59, 0.4, 0.77);

function useIosKeyboardHeight(): SharedValue<number> {
  const height = useSharedValue(0);
  useEffect(() => {
    const show = Keyboard.addListener("keyboardWillShow", (e) => {
      height.value = withTiming(e.endCoordinates.height, { duration: e.duration || 250, easing: IOS_KEYBOARD });
    });
    const hide = Keyboard.addListener("keyboardWillHide", (e) => {
      height.value = withTiming(0, { duration: e.duration || 250, easing: IOS_KEYBOARD });
    });
    return () => { show.remove(); hide.remove(); };
  }, [height]);
  return height;
}

function useNoKeyboard(): SharedValue<number> {
  return useSharedValue(0);
}

export const useKeyboardHeight =
  Platform.OS === "android" ? useAndroidKeyboardHeight : Platform.OS === "ios" ? useIosKeyboardHeight : useNoKeyboard;
