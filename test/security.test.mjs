import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { secureHtml } from "../scripts/security.mjs";

test("release policy hashes exact inline code and permits only intentional remote services", () => {
  const code = "console.log('offline build');";
  const html = secureHtml('<html><head></head><body><script type="module">' + code + '</script></body></html>');
  assert.ok(html.includes("'sha256-" + createHash("sha256").update(code).digest("base64") + "'"));
  assert.match(html, /default-src 'none'/); assert.match(html, /form-action 'none'/);
  assert.match(html, /worker-src 'self' blob: data:/);
  assert.match(html, /https:\/\/api.open-meteo.com https:\/\/tiles.openfreemap.org/);
  const scriptPolicy = html.match(/script-src ([^;]+)/)[1];
  assert.doesNotMatch(scriptPolicy, /unsafe-inline|unsafe-eval|https:|\*/);
  assert.match(secureHtml('<head></head><script src="app.js"></script>'), /script-src 'self'/);
});
