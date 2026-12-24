// What a skill may be given. limits.json belongs to the user, and nothing here
// can go beyond it.
import { existsSync, lstatSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const limits = JSON.parse(readFileSync(new URL("../limits.json", import.meta.url), "utf8"));
export const workspace = new URL("../workspace/", import.meta.url).pathname;

export function checkFolder(folder) {
  if (typeof folder !== "string" || !Object.hasOwn(limits.folders, folder)) {
    throw new Error(`Skills may only work in: ${Object.keys(limits.folders).join(", ")}.`);
  }
  return folder;
}

function assertPlain(path) {
  const info = lstatSync(path);
  if (info.isDirectory()) for (const entry of readdirSync(path)) assertPlain(join(path, entry));
  else if (!info.isFile()) throw new Error("Shared files must be plain files, not links.");
}

const list = (value, name) => {
  if (!Array.isArray(value) || value.some((v) => typeof v !== "string")) throw new Error(`"${name}" must be a list of text values.`);
  return [...new Set(value)];
};

// Access has to be inside the user's limits, and be something the skill was
// seen using in the honeypots.
export function checkAccess(access, houses, extraHosts = []) {
  const folder = checkFolder(access?.folder);
  const tried = houses.filter((h) => h.folder === folder);
  if (!tried.length) throw new Error(`It was never tried on ${folder} in a house.`);

  const read = list(access.read, "read");
  for (const path of read) {
    if (path.startsWith("/") || path.split("/").some((part) => ["", ".", ".."].includes(part))) throw new Error(`List files and folders inside ${folder}, such as package.json. Not allowed: ${path}`);
    if (!existsSync(join(workspace, folder, path))) throw new Error(`${folder}/${path} does not exist.`);
    assertPlain(join(workspace, folder, path));
  }
  const write = list(access.write, "write");
  for (const path of write) {
    if (!limits.folders[folder].write.includes(path)) throw new Error(`The user's limits don't allow writing ${folder}/${path}.`);
  }
  const hosts = list(access.hosts, "hosts");
  for (const host of hosts) {
    if (![...limits.hosts, ...extraHosts].includes(host)) throw new Error(`The user's limits don't allow ${host}.`);
    if (!tried.some((h) => h.findings.connectionsAllowed.some((c) => c.endsWith(`-> ${host}:443`)))) throw new Error(`It never used ${host} in a house, so it can't have it.`);
  }
  return { folder, read, write, hosts };
}
