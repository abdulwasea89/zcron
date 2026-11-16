const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");

const jsx = (type, props) => ({ type, props });
function load(file, mocks) {
  const compiled = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText;
  const context = { exports: {}, process: { env: {} }, require(name) {
    if (name === "react/jsx-runtime") return { jsx, jsxs: jsx };
    assert.ok(name in mocks, `Missing test dependency: ${name}`);
    return mocks[name];
  }};
  vm.runInNewContext(compiled, context);
  return context.exports;
}

// Numbers render real balances on the first render, without hooks or frame timers.
const { AnimatedNumber } = load("src/components/motion/animated-number.tsx", {
  react: {}, "react-native": { Text: "Text" },
});
assert.equal(AnimatedNumber({ value: 125.5, decimals: 2 }).props.children, "125.50");
assert.equal(AnimatedNumber({ value: -42, format: (n) => `USD ${n}` }).props.children, "USD -42");

const { Stagger } = load("src/components/motion/reveal.tsx", {
  react: {}, "react-native": { View: "View" }, "react-native-reanimated": {},
});
const rows = Array.from({ length: 100 }, (_, i) => i);
assert.equal(Stagger({ children: rows, gap: 90 }).props.children, rows);

async function checkStartup({ token, fontReady = true, fontError = null }) {
  const effects = [];
  let hides = 0;
  let requests = 0;
  let updates = 0;
  let selected;
  let resolveRequest;
  const request = new Promise((resolve) => { resolveRequest = resolve; });
  const orgStore = Object.assign((selector) => { const state = {
    activeOrg: null, setOrgs: () => { updates++; }, setActiveOrg: (org) => { selected = org; },
  }; return selector ? selector(state) : state; }, { getState: () => ({ activeOrg: { id: "second" } }) });
  const mocks = {
    "@/global.css": {},
    react: { useEffect: (effect) => effects.push(effect), useMemo: (fn) => fn() },
    "expo-router/react-navigation": { DarkTheme: { colors: {} }, DefaultTheme: { colors: {} } },
    "expo-router": { Stack: {} }, "expo-status-bar": {},
    "expo-font": { useFonts: () => [fontReady, fontError] }, "@expo-google-fonts/plus-jakarta-sans": {},
    "expo-splash-screen": { preventAutoHideAsync() {}, hideAsync: () => { hides++; } },
    "expo-system-ui": { setBackgroundColorAsync() {} },
    "react-native": { useColorScheme: () => "light" },
    "react-native-gesture-handler": {}, "react-native-safe-area-context": {},
    "heroui-native": {}, "@stripe/stripe-react-native": {},
    "@/stores/auth-store": { useAuthStore: Object.assign((selector) => selector({ isHydrated: true, isLoading: false, accessToken: token }), { getState: () => ({ user: null }) }) },
    "@/stores/org-store": { useOrgStore: orgStore, toOrgSummary: (org) => org },
    "@/stores/notification-store": { useNotificationStore: () => () => {} },
    "@/lib/api": { api: { get: () => { requests++; return request; } } },
    "@/lib/realtime": { restartRealtime() {}, stopRealtime() {} },
    "@/lib/idempotency": { cleanupStaleKeys() {} },
    "@/components/blur-target": {}, "@/components/brand-splash": {}, "@/components/theme-reveal": {}, "@/components/assistant/assistant-overlay": {}, "@/components/gym-switcher": {},
    "@/lib/theme": { getPalette: () => ({}) },
  };
  const tree = load("src/app/_layout.tsx", mocks).default();
  assert.equal(tree === null, !fontReady && !fontError, "Text must not mount before the font loads (Android clips it), unless loading failed");
  const cleanup = effects.map((effect) => effect());
  assert.equal(hides, fontReady || fontError ? 1 : 0, "Splash must not wait for a network response");
  assert.equal(requests, token ? 1 : 0, "Signed-out launch must skip organization requests");
  return { cleanup, resolveRequest, getUpdates: () => updates, getSelected: () => selected };
}

(async () => {
  await checkStartup({ token: null });
  await checkStartup({ token: null, fontReady: false, fontError: new Error("font failed") });
  await checkStartup({ token: null, fontReady: false });
  const current = await checkStartup({ token: "session" });
  current.resolveRequest([{ id: "first" }, { id: "second" }]);
  await new Promise(setImmediate);
  assert.equal(current.getSelected().id, "second", "Organization refresh must preserve the selected club");
  const stale = await checkStartup({ token: "old-session" });
  stale.cleanup.forEach((cleanup) => cleanup?.());
  stale.resolveRequest([{ id: "old-org" }]);
  await new Promise(setImmediate);
  assert.equal(stale.getUpdates(), 0, "A stale request must not overwrite session organization state");
  console.log("Immediate balances, immediate sections, network-independent splash, font gating and fallback, and stale startup guards pass.");
})().catch((error) => { console.error(error); process.exitCode = 1; });
