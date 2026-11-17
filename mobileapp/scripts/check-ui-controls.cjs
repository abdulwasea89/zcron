const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");
const jsx = (type, props) => ({ type, props });

function load(file, mocks = {}) {
  const compiled = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText;
  const context = { exports: {}, setTimeout: () => 0, require(name) {
    if (name === "react/jsx-runtime") return { jsx, jsxs: jsx };
    assert.ok(name in mocks, `Missing mock: ${name}`);
    return mocks[name];
  }};
  vm.runInNewContext(compiled, context);
  return context.exports;
}

const theme = load("src/lib/theme.ts");
let focused = false;
let focusCalls = 0;
let blurCalls = 0;
const { Input } = load("src/components/ui/input.tsx", {
  react: { forwardRef: (render) => (props) => render(props, null), useState: () => [focused, (value) => { focused = value; }] },
  "react-native": { Text: "Text", TextInput: "Input", View: "View", StyleSheet: { create: (styles) => styles }, useColorScheme: () => "light" },
  "@/lib/theme": theme,
});
const props = { label: "Amount", hint: "Enter your amount", onFocus: () => { focusCalls++; }, onBlur: () => { blurCalls++; } };
const boxStyle = (tree) => Object.assign({}, ...tree.props.children[1].props.style);
const input = (tree) => tree.props.children[1].props.children;
let field = Input(props);
assert.equal(boxStyle(field).borderRadius, theme.radius.md);
assert.equal(input(field).props.accessibilityLabel, "Amount");
input(field).props.onFocus({});
field = Input(props);
assert.equal(boxStyle(field).borderColor, theme.getTone(false, "accent").ink);
assert.equal(focusCalls, 1);
const invalid = Input({ ...props, error: "Amount is required" });
assert.equal(boxStyle(invalid).borderColor, theme.palette.light.danger, "Errors take precedence over focus");
assert.equal(invalid.props.children[2].props.accessibilityLiveRegion, "polite");
input(field).props.onBlur({});
assert.equal(blurCalls, 1);
assert.equal(boxStyle(Input(props)).borderColor, theme.palette.light.separator);
const disabled = input(Input({ ...props, editable: false }));
assert.equal(disabled.props.editable, false);
assert.equal(disabled.props.accessibilityState.disabled, true);

const Dialog = Object.assign(() => {}, { Portal: "Portal", Overlay: "Overlay", Content: "Content", Close: "Close", Title: "Title", Description: "Description" });
const { ConfirmDialog } = load("src/components/confirm-dialog.tsx", {
  react: {}, "react-native": { View: "View", Pressable: "Pressable" }, "heroui-native": { Dialog },
  "@/components/ui/button": { Button: "Button" }, "@/components/icon": { Icon: "Icon" },
  "@expo/vector-icons": { Ionicons: "Ionicons" }, "@/hooks/use-palette": { usePalette: () => ({ muted: "#777" }) },
});
let dismissals = 0;
const dialogProps = { open: true, title: "Rotate code?", onConfirm() {}, onOpenChange: () => { dismissals++; } };
ConfirmDialog(dialogProps).props.onOpenChange(false);
assert.equal(dismissals, 1);
const busy = ConfirmDialog({ ...dialogProps, loading: true });
busy.props.onOpenChange(false);
assert.equal(dismissals, 1, "A pending confirmation must stay open");
const content = busy.props.children.props.children[1];
// children: [DialogHeader (title row with its close button), actions row]
assert.equal(content.props.children[0].props.onClose, undefined, "Busy confirmations hide the close button");
assert.equal(typeof ConfirmDialog(dialogProps).props.children.props.children[1].props.children[0].props.onClose, "function", "Idle confirmations show a close button");
const actions = content.props.children[1].props.children;
assert.equal(actions[0].props.disabled, true);
assert.equal(actions[1].props.loading, true);
console.log("Input focus, blur, validation, disabled states, callbacks, and busy confirmation behavior pass.");

let refreshCalls = 0;
let themeSet = null;
const { AppScreen } = load("src/components/app-screen.tsx", {
  react: { useState: (v) => [v, () => {}] },
  "react-native": { Pressable: "Pressable", View: "View", ScrollView: "ScrollView", RefreshControl: "RefreshControl", useColorScheme: () => "light" },
  "@expo/vector-icons": { Ionicons: "Ionicons" },
  "@/stores/theme-store": { useThemeStore: (selector) => selector({ mode: "system", changeWithReveal: (m) => { themeSet = m; } }) },
  "react-native-safe-area-context": { useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) },
  "expo-router": { router: { back() {} } },
  "@/components/ui/text": { Text: "Text" }, "@/components/tab-bar": { useTabBarInset: () => 72, useDockLeadsWithAssistant: () => false },
  "@/components/ui/typography": { Eyebrow: "Eyebrow", Title: "Title", TitleCompact: "TitleCompact" },
  "@/hooks/use-palette": { usePalette: () => theme.palette.light },
  "@/lib/theme": theme,
  "@/components/notification-bell": { NotificationBell: "Bell" }, "@/components/icon": { Icon: "Icon" },
});
function descendants(node) {
  if (!node || typeof node !== "object") return [];
  const children = node.props?.children;
  return [node, ...(Array.isArray(children) ? children : [children]).flatMap(descendants)];
}
const screen = AppScreen({ title: "Home", children: null, onRefresh: () => { refreshCalls++; } });
// Pull-to-refresh is wired to the caller...
const scroll = descendants(screen).find((node) => node.type === "ScrollView");
scroll.props.refreshControl.props.onRefresh();
assert.equal(refreshCalls, 1, "Pull-to-refresh must invoke its caller");
// ...and screen-reader users get the same action by name on the title row.
const heading = descendants(screen).find((node) => node.props?.accessibilityRole === "header");
const titleRow = descendants(screen).find((node) => Array.isArray(node.props?.children) && node.props.children.includes(heading));
assert.ok(titleRow.props.accessibilityActions.some((a) => a.name === "refresh" && a.label === "Refresh page"), "Refresh must be reachable without the pull gesture");
titleRow.props.onAccessibilityAction({ nativeEvent: { actionName: "refresh" } });
assert.equal(refreshCalls, 2, "The refresh accessibility action must invoke its caller");
console.log("Pull-to-refresh and its accessible equivalent pass.");

const dash = AppScreen({ title: "Sarah", subtitle: "Good afternoon · Gym", headerVariant: "dashboard", children: null });
const themeToggle = descendants(dash).find((node) => node.props?.accessibilityLabel === "Switch to dark mode");
assert.ok(themeToggle, "Dashboards must offer a labelled theme toggle");
themeToggle.props.onPress({ nativeEvent: { pageX: 10, pageY: 10 } });
assert.equal(themeSet, "dark", "The theme toggle must switch to the opposite scheme");
console.log("Dashboard theme toggle passes.");

assert.ok(titleRow.props.className.includes("items-center"), "Heading row must vertically center its controls");
assert.ok(!descendants(titleRow).some((node) => node.type === "Bell"), "Inside tabs the bell lives in the dock, not the header");
const pushed = AppScreen({ title: "Details", children: null, showNotifications: true });
const pushedHeading = descendants(pushed).find((node) => node.props?.accessibilityRole === "header");
const pushedRow = descendants(pushed).find((node) => Array.isArray(node.props?.children) && node.props.children.includes(pushedHeading));
assert.ok(descendants(pushedRow).some((node) => node.type === "Bell"), "When shown, heading and notifications share a row");
assert.equal(descendants(screen).filter((node) => node.props?.accessibilityRole === "header").length, 1, "The page title must not be duplicated");

const { AuthScreen } = load("src/components/auth-screen.tsx", {
  react: { useEffect() {}, useState: (v) => [v, () => {}] },
  "react-native": { Keyboard: { addListener: () => ({ remove() {} }) }, KeyboardAvoidingView: "Keyboard", Platform: { OS: "ios" }, Pressable: "Pressable", ScrollView: "ScrollView", View: "View" },
  "react-native-safe-area-context": { useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) },
  "@expo/vector-icons": { Ionicons: "Ionicons" },
  "expo-router": { router: { back() {} } }, "@/components/ui/text": { Text: "Text" },
  "@/components/auth/flow-progress": { FlowProgress: "Progress" },
  "@/components/ui/typography": { TitleCompact: "TitleCompact" },
  "@/hooks/use-palette": { usePalette: () => theme.palette.light }, "@/lib/theme": theme,
});
const auth = AuthScreen({ title: "Welcome back", back: true, children: null });
const authHeading = descendants(auth).find((node) => node.props?.accessibilityRole === "header");
const authTitleRow = descendants(auth).find((node) => Array.isArray(node.props?.children) && node.props.children.includes(authHeading));
assert.ok(authTitleRow.props.className.includes("items-center"));
assert.ok(descendants(authTitleRow).some((node) => node.props?.accessibilityLabel === "Go back"), "Auth title and back button must share a row");
console.log("App and auth headings share centered rows with their controls, without duplicated titles.");
