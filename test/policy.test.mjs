import {test} from "node:test";
import assert from "node:assert/strict";
import {allowed, paths, origin, viewport} from "../policy.mjs";

test("the public check navigates only to the four published pages", () => {
  assert.equal(new Set(paths).size, 4);
  for (const path of paths) assert.ok(allowed(origin+path, "GET", "document"));
  for (const input of ["/studio", "/studio/videos?session=x", "/account", "/api", "/studio/images#private", "/robots.txt"]) {
    assert.equal(allowed(origin+input, "GET", "document"), false);
  }
});

test("scripts, fonts, styles and demo media are readable without enabling API requests", () => {
  for (const input of ["/bundle.mjs?v=asset-1", "/base.css", "/gallery/park.mp4", "/gallery/info.json", "/mark.svg", "/font.woff2"]) {
    assert.equal(allowed(origin+input, "GET", "fetch"), true);
  }
  for (const input of ["/api", "/api/list.json", "/api/data", "/auth/user.json", "/file.js?token=sample", "//other/a.js", "/a%2fapp.js", "/a.js?v=a&b=x", "/x.js#data", "/api/../api/user.json"]) {
    assert.equal(allowed(origin+input, "GET", "script"), false);
  }
});

test("cross-origin, credentialed, write, socket and malformed requests fail closed", () => {
  for (const input of ["https://quantura.studio.example/mark.svg", "https://quantura.studio:8000/a.js", "http://quantura.studio/mark.svg",
    "https://name@quantura.studio/a.js", "https://quantura.studio@invalid.example/a.js", "file:///a.js", "data:text/plain,ok", "invalid"]) {
    assert.equal(allowed(input, "GET", "image"), false);
  }
  for (const method of ["POST", "PUT", "DELETE", "OPTIONS", "PATCH", "HEAD"]) {
    assert.equal(allowed(origin+paths[0], method, "document"), false);
    assert.equal(allowed(origin+"/gallery/test.json", method, "fetch"), false);
  }
  for (const resource of ["websocket", "eventsource", "ping", "other", "document"]) {
    assert.equal(allowed(origin+"/anything.js", "GET", resource), false);
  }
});

test("use a fresh context per surface without an account or persisted state", () => {
  for (const width of [393,1440]) {
    const config = viewport(width);
    assert.equal(config.viewport.width, width);
    assert.equal(config.reducedMotion, "reduce");
    assert.equal(config.serviceWorkers, "block");
    assert.equal(config.storageState, undefined);
  }
  assert.throws(() => viewport(0));
});
