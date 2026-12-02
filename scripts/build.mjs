import { copyFile, mkdir, readFile } from "node:fs/promises";
import { build } from "vite";

await build();
await build({ mode: "offline" });

const offline = new URL("../dist-offline/index.html", import.meta.url);
const html = await readFile(offline, "utf8");
if (!/<script\b/.test(html) || /<script\b[^>]*\bsrc=|<link\b[^>]*rel="stylesheet"/i.test(html)) {
  throw new Error("The offline app must contain its own code and styles.");
}
const releaseDirectory = new URL("../releases/", import.meta.url);
await mkdir(releaseDirectory, { recursive: true });
await copyFile(offline, new URL("monsoon-access-lab.html", releaseDirectory));
console.log("Built the web app in dist and the standalone HTML in releases.");
