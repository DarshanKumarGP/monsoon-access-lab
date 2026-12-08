import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { CoordinationStore, restoreBackup } from "./store.mjs";

const [command, first, second] = process.argv.slice(2);
const database = path.resolve(process.env.MAL_DB ?? "coordination-data/team.sqlite");
if (command === "restore") {
  if (!first || !second) throw new Error("Usage: node server/manage.mjs restore BACKUP NEW_DATABASE");
  await restoreBackup(path.resolve(first), path.resolve(second));
  console.log("Restored to a new database; existing sessions were revoked. Set MAL_DB to the restored path before starting.");
} else {
  if (command === "init" && existsSync(database)) throw new Error("Database already exists. Use add-user or reset-password instead.");
  if (command !== "init" && !existsSync(database)) throw new Error("Initialize the database first.");
  mkdirSync(path.dirname(database), { recursive: true, mode: 0o700 });
  const store = new CoordinationStore(database);
  try {
    let credential;
    if (command === "init") credential = await store.addUser(first ?? "admin", "admin");
    else if (command === "add-user") credential = await store.addUser(first, second);
    else if (command === "reset-password") credential = await store.resetPassword(first);
    else if (command === "backup" && first) { await store.backupTo(path.resolve(first)); console.log("Private backup created. Keep it outside Git and protect it like the original database."); }
    else throw new Error("Commands: init [username], add-user USER ROLE, reset-password USER, backup NEW_PATH, restore BACKUP NEW_DATABASE");
    if (credential) console.log(`Account: ${credential.username}\nPassword (save privately): ${credential.password}\nUse Account settings after sign-in to change it.`);
  } finally { store.close(); }
}
