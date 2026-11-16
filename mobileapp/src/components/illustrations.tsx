import React from "react";
import { View } from "react-native";
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from "react-native-svg";

/**
 * Brand illustrations for onboarding and the welcome screen: a vivid green
 * sky, rolling hills, small trees and one bold "3D" object, faded into the
 * page at the bottom. Built from gradients so they're crisp at any size and
 * need no image assets. Decorative — hidden from assistive technology.
 */
export type Scene = "ring" | "coins" | "orbit";

const SKY_TOP = "#1d1733";
const SKY_BOTTOM = "#6b52b8";
const HILL_A = "#2b2245";
const HILL_B = "#221b37";

function Trees() {
  return (
    <G>
      {[
        [42, 214, 9],
        [312, 222, 7],
        [286, 206, 5],
      ].map(([x, y, r]) => (
        <G key={`${x}`}>
          <Rect x={x - 1} y={y} width={2} height={r * 2.2} fill="#120e1f" />
          <Circle cx={x} cy={y} r={r} fill="url(#tree)" />
        </G>
      ))}
    </G>
  );
}

function Hills() {
  return (
    <G>
      <Ellipse cx={70} cy={300} rx={190} ry={78} fill="url(#hillA)" />
      <Ellipse cx={300} cy={292} rx={170} ry={70} fill="url(#hillB)" />
      <Ellipse cx={180} cy={330} rx={260} ry={70} fill="url(#hillA)" />
    </G>
  );
}

function Ring() {
  return (
    <G>
      <Ellipse cx={180} cy={262} rx={92} ry={14} fill="#120e1f" opacity={0.35} />
      {/* one continuous ring: diagonal light→shade gradient, inner shadow, rim light */}
      <Circle cx={180} cy={150} r={86} stroke="url(#ringLight)" strokeWidth={46} fill="none" />
      <Circle cx={180} cy={150} r={64} stroke="#120e1f" strokeOpacity={0.18} strokeWidth={4} fill="none" />
      <Path d="M 112 118 A 76 76 0 0 1 206 76" stroke="#ffffff" strokeOpacity={0.5} strokeWidth={6} strokeLinecap="round" fill="none" />
      {/* steps up to the ring */}
      {[0, 1, 2, 3].map((i) => (
        <Rect key={i} x={142 - i * 10} y={236 + i * 9} width={76 + i * 20} height={10} rx={3} fill={i % 2 ? "#b99cf2" : "#d9c8fa"} />
      ))}
    </G>
  );
}

function Coins() {
  const coin = (y: number, key: number) => (
    <G key={key}>
      <Rect x={116} y={y} width={128} height={22} fill="url(#coinSide)" />
      <Ellipse cx={180} cy={y + 22} rx={64} ry={18} fill="url(#coinSide)" />
      <Ellipse cx={180} cy={y} rx={64} ry={18} fill="url(#coinTop)" />
      <Ellipse cx={180} cy={y} rx={42} ry={11} fill="none" stroke="#8a63d8" strokeWidth={3} />
    </G>
  );
  return (
    <G>
      <Ellipse cx={180} cy={256} rx={86} ry={14} fill="#120e1f" opacity={0.35} />
      {[226, 198, 170, 142, 114].map((y, i) => coin(y, i))}
      {/* a coin tumbling in */}
      <G transform="rotate(-24 262 78)">
        <Ellipse cx={262} cy={86} rx={30} ry={9} fill="url(#coinSide)" />
        <Ellipse cx={262} cy={78} rx={30} ry={9} fill="url(#coinTop)" />
      </G>
    </G>
  );
}

function Orbit() {
  return (
    <G>
      <Ellipse cx={180} cy={262} rx={70} ry={12} fill="#120e1f" opacity={0.35} />
      <Ellipse cx={180} cy={150} rx={150} ry={42} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={2} fill="none" transform="rotate(-14 180 150)" />
      <Circle cx={180} cy={150} r={74} fill="url(#sphere)" />
      <Ellipse cx={156} cy={118} rx={26} ry={16} fill="#ffffff" opacity={0.35} transform="rotate(-30 156 118)" />
      <Path d="M 34 182 A 150 42 -14 0 0 326 118" stroke="#ffffff" strokeOpacity={0.7} strokeWidth={2.5} fill="none" />
      {[
        [48, 170, 15, "url(#lime)"],
        [314, 112, 12, "url(#skyBall)"],
        [262, 214, 10, "url(#lilac)"],
        [96, 92, 8, "url(#lime)"],
      ].map(([x, y, r, f]) => (
        <Circle key={`${x}`} cx={x as number} cy={y as number} r={r as number} fill={f as string} />
      ))}
    </G>
  );
}

export function Illustration({ scene, fadeTo, height = 340 }: { scene: Scene; fadeTo: string; height?: number }) {
  return (
    <View style={{ height, width: "100%" }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 360 340" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={SKY_TOP} />
            <Stop offset="1" stopColor={SKY_BOTTOM} />
          </LinearGradient>
          <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={fadeTo} stopOpacity="0" />
            <Stop offset="1" stopColor={fadeTo} stopOpacity="1" />
          </LinearGradient>
          <RadialGradient id="hillA" cx="0.4" cy="0.2" r="0.8">
            <Stop offset="0" stopColor="#3b2f60" />
            <Stop offset="1" stopColor={HILL_A} />
          </RadialGradient>
          <RadialGradient id="hillB" cx="0.6" cy="0.2" r="0.8">
            <Stop offset="0" stopColor="#332953" />
            <Stop offset="1" stopColor={HILL_B} />
          </RadialGradient>
          <RadialGradient id="tree" cx="0.35" cy="0.3" r="0.8">
            <Stop offset="0" stopColor="#efe6ff" />
            <Stop offset="1" stopColor="#9a74e6" />
          </RadialGradient>
          <LinearGradient id="ringLight" x1="0.15" y1="0" x2="0.85" y2="1">
            <Stop offset="0" stopColor="#f3ecff" />
            <Stop offset="0.55" stopColor="#c4a7f5" />
            <Stop offset="1" stopColor="#7c4ddc" />
          </LinearGradient>
          <LinearGradient id="coinTop" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#f4eeff" />
            <Stop offset="1" stopColor="#c8adf6" />
          </LinearGradient>
          <LinearGradient id="coinSide" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#8a63d8" />
            <Stop offset="0.5" stopColor="#b18fee" />
            <Stop offset="1" stopColor="#6a45c4" />
          </LinearGradient>
          <RadialGradient id="sphere" cx="0.35" cy="0.3" r="0.75">
            <Stop offset="0" stopColor="#ffe0c7" />
            <Stop offset="0.5" stopColor="#ff9a5c" />
            <Stop offset="1" stopColor="#d4551f" />
          </RadialGradient>
          <RadialGradient id="lime" cx="0.35" cy="0.3" r="0.8">
            <Stop offset="0" stopColor="#f7f2ff" />
            <Stop offset="1" stopColor="#a582ea" />
          </RadialGradient>
          <RadialGradient id="skyBall" cx="0.35" cy="0.3" r="0.8">
            <Stop offset="0" stopColor="#e6f3ff" />
            <Stop offset="1" stopColor="#5aa6ef" />
          </RadialGradient>
          <RadialGradient id="lilac" cx="0.35" cy="0.3" r="0.8">
            <Stop offset="0" stopColor="#f0ebff" />
            <Stop offset="1" stopColor="#9a86e8" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="360" height="340" fill="url(#sky)" />
        <Hills />
        <Trees />
        {scene === "ring" ? <Ring /> : scene === "coins" ? <Coins /> : <Orbit />}
        <Rect x="0" y="250" width="360" height="90" fill="url(#fade)" />
      </Svg>
    </View>
  );
}
