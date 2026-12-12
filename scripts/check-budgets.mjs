import { readFile, readdir, stat } from "node:fs/promises";
import { gzipSync } from "node:zlib";

const dist = new URL("../dist/", import.meta.url);
const entry = await readFile(new URL("index.html", dist), "utf8");
const initial = [...entry.matchAll(/(?:src|href)="(\.\/assets\/[^"]+\.(?:js|css))"/g)].map(match => match[1]);
if (!initial.some(name => name.endsWith(".js")) || !initial.some(name => name.endsWith(".css"))) {
  throw new Error("Could not measure the initial script and stylesheet.");
}
const assets = await readdir(new URL("assets/", dist));
const compressed = async file => gzipSync(await readFile(new URL(file, dist))).length;
const [first, chunks, offline] = await Promise.all([
  Promise.all(initial.map(compressed)),
  Promise.all(assets.filter(f => f.endsWith(".js")).map(f => compressed("assets/" + f))),
  stat(new URL("../releases/monsoon-access-lab.html", import.meta.url))
]);

const budgets = [
  ["Initial JS and CSS (gzip)", first.reduce((sum, n) => sum + n, 0), 320 * 1024],
  ["Largest JS chunk (gzip)", Math.max(...chunks), 560 * 1024],
  ["Offline HTML", offline.size, 4 * 1024 * 1024]
];
for (const [name, actual, limit] of budgets) {
  console.log(name + " " + actual + " bytes / " + limit);
  if (actual > limit) process.exitCode = 1;
}
