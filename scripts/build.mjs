import { mkdir, readFile, writeFile } from "node:fs/promises";
import { build } from "vite";

await build();
await build({ mode: "offline" });

const offline = new URL("../dist-offline/index.html", import.meta.url);
const html = await readFile(offline, "utf8");
if (!/<script\b/.test(html) || /<script\b[^>]*\bsrc=|<link\b[^>]*rel="stylesheet"/i.test(html)) {
  throw new Error("The offline app must contain its own code and styles.");
}

const shippedPackages = ["react", "react-dom", "scheduler", "leaflet", "lucide-react", "@fontsource-variable/inter"];
const notices = (await Promise.all(shippedPackages.map(async name =>
  name + "\n" + (await readFile(new URL("../node_modules/" + name + "/LICENSE", import.meta.url), "utf8")).trim()
))).join("\n\n");
const dist = new URL("../dist/", import.meta.url);
await writeFile(new URL("third-party-notices.txt", dist), notices + "\n");
const releaseDirectory = new URL("../releases/", import.meta.url);
await mkdir(releaseDirectory, { recursive: true });
const licensedHtml = html + "\n<!-- Bundled component licenses\n" + notices.replaceAll("-->", "--&gt;") + "\n-->\n";
await writeFile(new URL("monsoon-access-lab.html", releaseDirectory), licensedHtml, "utf8");
console.log("Built the web app in dist and the standalone HTML in releases.");
