import assert from "node:assert/strict";
import { test } from "node:test";
import { addressFor, hostRedirect } from "./hosts.ts";

const APP = "app.zcron.online";

test("sign-in and app pages move from the website to the app address", () => {
  for (const host of ["zcron.online", "www.zcron.online", "WWW.ZCRON.ONLINE:443"]) {
    for (const path of ["/login", "/register", "/app", "/app/members", "/join/GYM-1", "/redeem/member", "/forgot-password"]) {
      assert.deepEqual(hostRedirect(host, path, APP), { host: APP, path });
    }
  }
});

test("the public website stays where it is", () => {
  for (const path of ["/", "/pricing", "/contact", "/application", "/loginhelp"]) {
    assert.equal(hostRedirect("www.zcron.online", path, APP), null);
  }
});

test("the app address never redirects its own pages, so there is no loop", () => {
  for (const path of ["/login", "/app", "/join/GYM-1"]) assert.equal(hostRedirect(APP, path, APP), null);
  assert.deepEqual(hostRedirect(APP, "/", APP), { host: APP, path: "/app" });
});

test("nothing happens locally, on previews, or without the setting", () => {
  assert.equal(hostRedirect("localhost:3000", "/login", APP), null);
  assert.equal(hostRedirect("acron-web.vercel.app", "/login", APP), null);
  assert.equal(hostRedirect("www.zcron.online", "/login", undefined), null);
});

test("website pages opened on the app address go back to the main domain", () => {
  assert.deepEqual(hostRedirect(APP, "/pricing", APP), { host: "zcron.online", path: "/pricing" });
  assert.equal(hostRedirect("zcron.online", "/pricing", APP), null);
});

test("links show the address they really lead to", () => {
  const link = (href) => addressFor(href, "https://zcron.online", "https://app.zcron.online");
  assert.equal(link("/login"), "https://app.zcron.online/login");
  assert.equal(link("/register?plan=pro"), "https://app.zcron.online/register?plan=pro");
  assert.equal(link("/"), "https://zcron.online/");
  assert.equal(link("/#plans"), "https://zcron.online/#plans");
  assert.equal(link("/terms"), "https://zcron.online/terms");
  for (const href of ["#top", "https://example.com", "//example.com", "mailto:a@b.com", "/api/download/x"]) assert.equal(link(href), href);
  assert.equal(addressFor("/login", undefined, undefined), "/login");
});


test("additional policy pages use the public domain", () => {
  for (const path of ["/acceptable-use", "/billing-policy"]) {
    assert.deepEqual(hostRedirect(APP, path, APP), { host: "zcron.online", path });
    assert.equal(addressFor(path, "https://zcron.online", "https://app.zcron.online"), `https://zcron.online${path}`);
  }
});
