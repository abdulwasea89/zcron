import React from "react";
import { useColorScheme } from "react-native";
import { TabGlyphIcon } from "@/components/tab-icons";
import type { TabGlyph } from "@/components/tab-icons";
import { getPalette } from "@/lib/theme";

export interface TabSymbol { glyph: TabGlyph }

/** Dock glyph: filled and foreground when current, outlined and muted otherwise. */
export function TabIcon({ symbol, focused }: { symbol: TabSymbol; focused: boolean }) {
  const p = getPalette(useColorScheme() === "dark");
  return <TabGlyphIcon name={symbol.glyph} active={focused} size={21} color={focused ? p.foreground : p.muted} />;
}
