import React from "react";
import { View, useColorScheme } from "react-native";
import { Eyebrow } from "@/components/ui/typography";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { getPalette, spring } from "@/lib/theme";
import type { FlowPosition } from "@/lib/flow";

/** Rail thickness. Thin enough to read as a hairline, thick enough to see. */
const TRACK_HEIGHT = 4;

interface FlowProgressProps {
  position: FlowPosition;
}

/**
 * Progress rail for a multi-screen sign-up flow.
 *
 * A single continuous bar rather than a row of dots: dots imply you can jump
 * between steps, and at seven steps they shrink to noise. The fill springs to
 * its new width on mount so advancing a screen reads as forward movement
 * instead of a cut, and the "Step 2 of 7" caption keeps the exact position
 * legible for anyone who can't infer it from bar length alone.
 */
export function FlowProgress({ position }: FlowProgressProps) {
  const { step, total, label } = position;
  const isDark = useColorScheme() === "dark";
  const p = getPalette(isDark);
  const reducedMotion = useReducedMotion();

  const target = step / total;
  // Starts one step back so the bar animates *into* its position on mount —
  // the screen transition and the fill then read as one movement. The first
  // step has nowhere to grow from, so it just appears filled.
  const fraction = useSharedValue(step === 1 ? target : (step - 1) / total);

  React.useEffect(() => {
    fraction.value = reducedMotion
      ? withTiming(target, { duration: 200 })
      : withSpring(target, spring.standard);
  }, [target, reducedMotion, fraction]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${fraction.value * 100}%`,
  }));

  return (
    <View
      className="gap-2"
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: total, now: step }}
    >
      {/* The screen's own title names the step, so the rail only says where
          you are. The label stays available to screen readers. */}
      <Eyebrow className="text-muted" accessibilityLabel={`${label}, step ${step} of ${total}`}>
        Step {step} of {total} · {label}
      </Eyebrow>

      <View
        className="overflow-hidden rounded-full"
        style={{ height: TRACK_HEIGHT, backgroundColor: p.surfaceTertiary }}
      >
        <Animated.View
          style={[
            { height: TRACK_HEIGHT, borderRadius: TRACK_HEIGHT, backgroundColor: p.accent },
            fillStyle,
          ]}
        />
      </View>
    </View>
  );
}
