import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { CoordinationStore } from "./store.mjs";
import { createCoordinationServer } from "./http.mjs";

const database = path.resolve(process.env.MAL_DB ?? "coordination-data/team.sqlite");
if (!existsSync(database)) throw new Error("Initialize the team server first: npm run coordination:init");
mkdirSync(path.dirname(database), { recursive: true });
const store = new CoordinationStore(database);
const host = process.env.MAL_HOST ?? "127.0.0.1", port = Number(process.env.MAL_PORT ?? 4174);
const origin = process.env.MAL_ORIGIN ?? `http://127.0.0.1:${port}`;
if (host !== "127.0.0.1" && !origin.startsWith("https://")) throw new Error("Remote hosting requires MAL_ORIGIN with HTTPS and a TLS reverse proxy.");
const server = createCoordinationServer({ store, origin });
server.listen(port, host, () => console.log(`Team workspace: ${origin}/#/coordinate`));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => { server.close(() => { store.close(); process.exit(0); }); server.closeIdleConnections(); });
