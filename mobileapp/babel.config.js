module.exports = function (api) {
  api.cache(true);
  return {
    // zustand's middleware reads `import.meta.env`, which a classic web script
    // can't parse; this rewrites it so the web build loads.
    presets: [["babel-preset-expo", { unstable_transformImportMeta: true }]],
  };
};
