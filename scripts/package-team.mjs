import { spawnSync } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
await mkdir(new URL("../releases/", import.meta.url), { recursive: true });
// Only explicitly named source and built assets enter the archive. Never include runtime databases.
const files = ["dist", "server", "src/exercise.mjs", "src/capacity.mjs", "src/reports.mjs", "src/coordination-model.mjs", "site/model.mjs", "site/data/east-bengaluru.mjs", "COORDINATION.md", "SECURITY.md", "SOURCES.md", "LICENSE"];
const result = spawnSync("tar", ["-czf", "releases/monsoon-team-server.tar.gz", ...files], { cwd: root, windowsHide: true, stdio: "inherit" });
if (result.error || result.status !== 0) throw result.error ?? new Error("Team server packaging failed. Install the standard tar utility.");
console.log("Packaged the dependency-free team server in releases/monsoon-team-server.tar.gz.");
