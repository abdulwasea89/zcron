const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");

const source = fs.readFileSync("src/lib/theme.ts", "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const context = { exports: {} };
vm.runInNewContext(compiled, context);
const { palette, getTone, getPastel, PASTELS, summaryPalette } = context.exports;

function luminance(hex) {
  const channels = hex.slice(1).match(/../g).map((channel) => parseInt(channel, 16) / 255)
    .map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}
function contrast(first, second) {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
/** Flatten an `rgba()` tone fill over the surface it sits on. */
function composite(fill, base) {
  const m = fill.match(/rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/);
  if (!m) return fill;
  const [r, g, b] = base.slice(1).match(/../g).map((c) => parseInt(c, 16));
  const a = Number(m[4]);
  return "#" + [m[1], m[2], m[3]].map((c, i) => Math.round(Number(c) * a + [r, g, b][i] * (1 - a)).toString(16).padStart(2, "0")).join("");
}
assert.equal(contrast("#ffffff", "#ffffff"), 1);
assert.equal(contrast("#000000", "#ffffff"), 21);

for (const [scheme, colors] of Object.entries(palette)) {
  for (const background of [colors.background, colors.surface]) {
    for (const text of [colors.foreground, colors.muted, getTone(scheme === "dark", "accent").ink]) {
      assert.ok(contrast(text, background) >= 4.5, `${scheme}: ${text} needs more contrast on ${background}`);
    }
  }
  assert.ok(contrast(colors.accentForeground, colors.accent) >= 4.5, `${scheme}: primary button text needs more contrast`);
  assert.ok(contrast(colors.accent, colors.background) >= 3, `${scheme}: accent needs 3:1 as a non-text indicator`);
  for (const tone of ["accent", "success", "warning", "danger", "info", "neutral"]) {
    const { fill, ink } = getTone(scheme === "dark", tone);
    const solid = composite(fill, colors.surface);
    assert.ok(contrast(ink, solid) >= 4.5, `${scheme}: ${tone} ink ${ink} needs 4.5:1 on its fill ${solid}`);
  }
  for (const name of PASTELS) {
    const { fill, ink } = getPastel(scheme === "dark", name);
    assert.ok(contrast(ink, fill) >= 4.5, `${scheme}: pastel ${name} ink needs 4.5:1`);
  }
  assert.ok(contrast(colors.inkForeground, colors.ink) >= 4.5, `${scheme}: primary (ink) button text needs 4.5:1`);
  assert.ok(contrast(palette.light.ink, colors.lime) >= 4.5, `${scheme}: ink on lime highlight needs 4.5:1`);
}
for (const bg of [summaryPalette.gradientFrom, summaryPalette.gradientTo, summaryPalette.background]) {
  for (const text of [summaryPalette.foreground, summaryPalette.muted, summaryPalette.accent]) {
    assert.ok(contrast(text, bg) >= 4.5, `Hero text ${text} needs 4.5:1 on ${bg}`);
  }
}
console.log("Light/dark body, muted, accent, tone badges, pastels, ink and accent buttons, lime highlight and hero card contrast pass.");
