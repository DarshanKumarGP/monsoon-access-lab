import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { build } from "vite";
import { secureHtml } from "./security.mjs";

await build();
await build({ mode: "offline" });

const offline = new URL("../dist-offline/index.html", import.meta.url);
const html = secureHtml(await readFile(offline, "utf8"));
await writeFile(offline, html);
const webEntry = new URL("../dist/index.html", import.meta.url);
await writeFile(webEntry, secureHtml(await readFile(webEntry, "utf8")));
if (!/<script\b/.test(html) || /<script\b[^>]*\bsrc=|<link\b[^>]*rel="stylesheet"/i.test(html)) {
  throw new Error("The offline app must contain its own code and styles.");
}

const shippedPackages = ["react", "react-dom", "scheduler", "leaflet", "lucide-react", "@fontsource-variable/inter", "maplibre-gl"];
const licenses = new Map();
async function collectLicenses(name) {
  if (licenses.has(name)) return;
  const directory = new URL("../node_modules/" + name + "/", import.meta.url);
  const metadata = JSON.parse(await readFile(new URL("package.json", directory), "utf8"));
  const licenseFiles = (await readdir(directory)).filter(file => /^(licen[cs]e|copying)(\..*)?$/i.test(file));
  let licenseText;
  if (licenseFiles.length) licenseText = (await Promise.all(licenseFiles.sort().map(file => readFile(new URL(file, directory), "utf8")))).join("\n").trim();
  else if (name === "murmurhash-js") {
    // This package publishes its full MIT notice in the README.
    const readme = await readFile(new URL("README.md", directory), "utf8");
    licenseText = readme.slice(readme.indexOf("## License (MIT)"));
    if (!licenseText.includes("Copyright (c) 2011 Gary Court") || !licenseText.includes("THE SOFTWARE IS PROVIDED")) {
      throw new Error("Missing embedded redistribution notice for " + name);
    }
  } else throw new Error("Missing redistribution notice for " + name);
  licenses.set(name, name + " " + metadata.version + "\n" + licenseText);
  for (const dependency of Object.keys(metadata.dependencies ?? {})) await collectLicenses(dependency);
}
for (const name of shippedPackages) await collectLicenses(name);
const notices = [...licenses.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, notice]) => notice).join("\n\n");
const dist = new URL("../dist/", import.meta.url);
await writeFile(new URL("third-party-notices.txt", dist), notices + "\n");
const releaseDirectory = new URL("../releases/", import.meta.url);
await mkdir(releaseDirectory, { recursive: true });
const licensedHtml = html + "\n<!-- Bundled component licenses\n" + notices.replaceAll("-->", "--&gt;") + "\n-->\n";
await writeFile(new URL("monsoon-access-lab.html", releaseDirectory), licensedHtml, "utf8");
console.log("Built the web app in dist and the standalone HTML in releases.");
await import("./check-budgets.mjs");
await import("./package-team.mjs");
