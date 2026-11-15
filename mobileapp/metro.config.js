const { getDefaultConfig } = require("expo/metro-config");
const { withUniwindConfig } = require("uniwind/metro");

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// expo-sqlite's web worker imports wa-sqlite.wasm; Metro treats .wasm as a
// source file unless it's registered as an asset extension.
config.resolver.assetExts.push("wasm");

// Stripe's React Native SDK is native-only. The web build (used for previews)
// resolves it to a stand-in that reports card payment as phone-only.
const resolveDefault = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === "web" && moduleName === "@stripe/stripe-react-native") {
    return { type: "sourceFile", filePath: require.resolve("./src/lib/web-stubs/stripe-react-native.tsx") };
  }
  return (resolveDefault ?? context.resolveRequest)(context, moduleName, platform);
};

// withUniwindConfig must stay the outermost wrapper — it owns the Metro
// transformer that compiles Tailwind classNames at build time.
module.exports = withUniwindConfig(config, {
  cssEntryFile: "./src/global.css",
  dtsFile: "./src/uniwind-types.d.ts",
});
