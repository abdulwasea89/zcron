import React from "react";
import { View } from "react-native";
import { Text } from "@/components/ui/text";
import { fonts } from "@/lib/theme";

/**
 * Minimal Markdown for assistant replies: paragraphs, `- ` / `* ` bullets,
 * `1.` numbered items, `#` headings and `**bold**`. Enough for chat answers
 * without pulling in a Markdown dependency; anything else renders as text.
 */
function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
          <Text key={i} style={{ fontFamily: fonts.semibold }} className="text-foreground">{part.slice(2, -2)}</Text>
        ) : (
          part
        ),
      )}
    </>
  );
}

export function MarkdownText({ children }: { children: string }) {
  // Models often escape characters like "\$" that we render literally anyway.
  const lines = children.replace(/\r/g, "").replace(/\\([$%&#_~])/g, "$1").split("\n");
  return (
    <View className="gap-2">
      {lines.map((raw, i) => {
        const line = raw.trimEnd();
        if (!line.trim()) return null;
        const heading = line.match(/^#{1,4}\s+(.*)$/);
        if (heading) {
          return <Text key={i} type="body" weight="bold" className="mt-1 text-foreground"><Inline text={heading[1]} /></Text>;
        }
        const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
        const numbered = line.match(/^\s*(\d+)[.)]\s+(.*)$/);
        if (bullet || numbered) {
          return (
            <View key={i} className="flex-row gap-2 pl-1">
              <Text type="body" className="text-muted" style={{ lineHeight: 24 }}>{numbered ? `${numbered[1]}.` : "•"}</Text>
              <Text type="body" selectable className="flex-1 text-foreground" style={{ lineHeight: 24 }}>
                <Inline text={numbered ? numbered[2] : bullet![1]} />
              </Text>
            </View>
          );
        }
        return (
          <Text key={i} type="body" selectable className="text-foreground" style={{ lineHeight: 24 }}>
            <Inline text={line} />
          </Text>
        );
      })}
    </View>
  );
}
