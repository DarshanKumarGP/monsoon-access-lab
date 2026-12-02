import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { Script } from "node:vm";

const output = new URL("../dist/", import.meta.url);
const source = name => readFile(new URL("../site/" + name, import.meta.url), "utf8");
const [html, css, ...modules] = await Promise.all([
  "index.html", "styles.css", "data/east-bengaluru.mjs", "model.mjs", "map.mjs", "app.mjs"
].map(source));
const version = createHash("sha256").update(JSON.stringify([html, css, ...modules])).digest("hex").slice(0, 12);
const stamp = (text, pattern) => text.replace(pattern, (_, path) => path + "?v=" + version + '"');
await mkdir(output, { recursive: true });
await cp(new URL("../site/", import.meta.url), output, { recursive: true });
await Promise.all([
  writeFile(new URL("index.html", output), stamp(html, /((?:href|src)="\.\/(?:styles\.css|app\.mjs))"/g)),
  writeFile(new URL("app.mjs", output), stamp(modules.at(-1), /(from "\.\/[^"]+\.mjs)"/g))
]);

const script = '"use strict";\n' + modules.map(module =>
  module.replace(/^import .*;\r?$/gm, "").replace(/^export /gm, "")
).join("\n");
new Script(script, { filename: "monsoon-access-lab.html" });
const standalone = html
  .replace('<link rel="stylesheet" href="./styles.css">', () => "<style>" + css + "</style>")
  .replace('<script type="module" src="./app.mjs"></script>', "")
  .replace("</body>", () => "<script>" + script.replaceAll("</script", "<\\/script") + "</script>\n</body>");

const release = new URL("../releases/", import.meta.url);
await mkdir(release, { recursive: true });
await writeFile(new URL("monsoon-access-lab.html", release), standalone, "utf8");
process.stdout.write("Static site written to dist and offline HTML written to releases.\n");
