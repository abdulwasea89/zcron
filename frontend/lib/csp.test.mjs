import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// Turbopack sets script URLs as plain strings: this directive breaks every app page.
test("the app's security policy lets the bundler load its code", () => {
  const proxy = readFileSync(new URL("../proxy.ts", import.meta.url), "utf8");
  assert.ok(!/require-trusted-types-for 'script'/.test(proxy));
  assert.ok(proxy.includes("'strict-dynamic'") && proxy.includes("'nonce-"));
});
