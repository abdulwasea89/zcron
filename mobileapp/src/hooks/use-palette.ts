import { useColorScheme } from "react-native";
import { getPalette, type Palette } from "@/lib/theme";

/** The literal palette for the current color scheme (for native props that can't take a class). */
export function usePalette(): Palette {
  return getPalette(useColorScheme() === "dark");
}

/** Placeholder color for raw `TextInput`s outside the shared `Input`. */
export function usePlaceholderColor(): string {
  return usePalette().placeholder;
}
