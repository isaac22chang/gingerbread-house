// What the user has chosen to allow, for one exact version of a skill. Only
// bin/allow.mjs writes this file. It sits outside the agent's workspace, and
// none of the agent's tools can change it.
import { existsSync, readFileSync, writeFileSync } from "node:fs";

export const allowedFile = new URL("../allowed.json", import.meta.url).pathname;

const all = (file) => (existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {});

export function allowedFor(skill, file = allowedFile) {
  const saved = all(file);
  return Object.hasOwn(saved, skill.hash) ? saved[skill.hash].behaviors : [];
}

export function setAllowed(skill, behaviors, file = allowedFile) {
  const saved = all(file);
  if (behaviors.length) saved[skill.hash] = { skill: skill.name, behaviors, at: new Date().toISOString() };
  else delete saved[skill.hash];
  writeFileSync(file, `${JSON.stringify(saved, null, 2)}\n`);
}

export const allowedHosts = (allowed) => allowed.filter((b) => b.startsWith("contact ")).map((b) => b.slice("contact ".length));
