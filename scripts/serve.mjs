import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../site", import.meta.url));
const types = new Map([
  [".html", "text/html"], [".css", "text/css"], [".mjs", "text/javascript"],
  [".json", "application/json"]
]);
const port = Number(process.env.MONSOON_PORT || 4173);
createServer(async (request, response) => {
  const requestUrl = new URL(request.url, "http://localhost");
  let file;
  try {
    const pathname = decodeURIComponent(requestUrl.pathname);
    file = resolve(root, "." + (pathname === "/" ? "/index.html" : pathname));
    if (!file.startsWith(root + sep) || !(await stat(file)).isFile()) {
      response.writeHead(404).end("Not found.");
      return;
    }
  } catch {
    response.writeHead(404).end("Not found.");
    return;
  }
  response.writeHead(200, {
    "Content-Type": (types.get(file.slice(file.lastIndexOf("."))) ?? "application/octet-stream") + "; charset=utf-8",
    "Cache-Control": "no-store"
  });
  if (request.method === "HEAD") {
    response.end();
    return;
  }
  createReadStream(file).pipe(response);
}).listen(port, "127.0.0.1", () => process.stdout.write("Local: http://127.0.0.1:" + port + "\n"));
