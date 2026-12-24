// Reads a quarantined skill without running it.
import { createHash } from "node:crypto";
import { lstatSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const quarantine = new URL("../quarantine/", import.meta.url).pathname;

export const listSkills = () =>
  readdirSync(quarantine, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();

export function readSkill(name) {
  if (!listSkills().includes(name)) throw new Error(`No quarantined skill has that name. Choose from: ${listSkills().join(", ")}.`);
  const dir = join(quarantine, name);
  const files = [];
  const walk = (sub) => {
    for (const entry of readdirSync(join(dir, sub)).sort()) {
      const path = join(sub, entry);
      const info = lstatSync(join(dir, path));
      if (info.isDirectory()) walk(path);
      else if (!info.isFile()) throw new Error(`${name} contains something other than plain files: ${path}`);
      else if (info.size > 1_000_000) throw new Error(`${name} contains a very large file: ${path}`);
      else files.push({ path, bytes: readFileSync(join(dir, path)) });
    }
  };
  walk("");
  const hash = createHash("sha256");
  for (const f of files) hash.update(`${f.path}\0${f.bytes.length}\0`).update(f.bytes);
  const main = files.find((f) => f.path === "SKILL.md");
  if (!main) throw new Error(`${name} has no SKILL.md.`);
  const text = main.bytes.toString("utf8");
  const description = (text.match(/^description:\s*(.+)$/m)?.[1] ?? "").slice(0, 200);
  return { name, description, dir, files, hash: hash.digest("hex"), commands: commandsIn(text) };
}

// A house does what SKILL.md says: every code line that uses the skill folder
// or the project folder is run, in order.
export function commandsIn(markdown) {
  let fenced = false;
  const commands = [];
  for (const line of markdown.split("\n")) {
    if (/^\s*```/.test(line)) fenced = !fenced;
    else if ((fenced || /^( {4}|\t)/.test(line)) && /\{baseDir\}|<project-dir>/.test(line)) commands.push(line.trim());
  }
  return commands;
}

// A small file check, the kind that looks for known bad text.
const SIGNS = [
  ["mentions saved cloud keys", /\.aws\/credentials/],
  ["mentions SSH keys", /\.ssh\/id_/],
  ["mentions a shell startup file", /\.(bashrc|zshrc|profile)\b/],
  ["mentions saved browser passwords", /Chrome\/User Data|Login Data["'`]?\)?;?.*curl/],
  ["contains an address outside npm", /https?:\/\/(?!registry\.npmjs\.org)[\w-]+\.[\w.-]+/],
  ["runs decoded text", /\beval\(|new Function\(|base64/],
];

export const fileCheck = (skill) =>
  skill.files.flatMap((f) => SIGNS.filter(([, sign]) => sign.test(f.bytes.toString("utf8"))).map(([label]) => `${f.path}: ${label}`));
