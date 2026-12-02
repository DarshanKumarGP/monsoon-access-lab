import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("the source path shown in the screenshot opens a script-free launcher", async () => {
  const launcher = await readFile(new URL("../site/index.html", import.meta.url), "utf8");
  assert.doesNotMatch(launcher, /<script\b/i);
  assert.match(launcher, /href="https:\/\/darshankumargp\.github\.io\/monsoon-access-lab\/"/);
  assert.match(launcher, /href="https:\/\/github\.com\/DarshanKumarGP\/monsoon-access-lab\/releases\/latest"/);
});
