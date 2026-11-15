module.exports = function (api) {
  api.cache(true);
  return {
    // babel-preset-expo is nested under expo in this install.
    // zustand's middleware reads `import.meta.env`, which a classic web script
    // can't parse; this rewrites it so the web build loads.
    presets: [[require.resolve("expo/node_modules/babel-preset-expo"), { unstable_transformImportMeta: true }]],
  };
};
