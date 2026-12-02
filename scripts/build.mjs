import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { Script } from "node:vm";

const output = new URL("../dist/", import.meta.url);
await mkdir(output, { recursive: true });
await cp(new URL("../site/", import.meta.url), output, { recursive: true });
const source = name => readFile(new URL("../site/" + name, import.meta.url), "utf8");
const [html, css, ...modules] = await Promise.all([
  "index.html", "styles.css", "data/east-bengaluru.mjs", "model.mjs", "map.mjs", "app.mjs"
].map(source));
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
