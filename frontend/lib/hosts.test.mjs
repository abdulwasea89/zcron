import assert from "node:assert/strict";
import { test } from "node:test";
import { hostRedirect } from "./hosts.ts";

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
  for (const path of ["/login", "/app", "/join/GYM-1", "/pricing"]) assert.equal(hostRedirect(APP, path, APP), null);
  assert.deepEqual(hostRedirect(APP, "/", APP), { host: APP, path: "/app" });
});

test("nothing happens locally, on previews, or without the setting", () => {
  assert.equal(hostRedirect("localhost:3000", "/login", APP), null);
  assert.equal(hostRedirect("acron-web.vercel.app", "/login", APP), null);
  assert.equal(hostRedirect("www.zcron.online", "/login", undefined), null);
});
