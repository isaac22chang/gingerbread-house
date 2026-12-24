#!/usr/bin/env node
// Lets you allow something a blocked skill did, if you expected it.
//   npm run allow -- <skill>          choose what to allow
//   npm run allow -- <skill> --undo   take it back
import { createInterface } from "node:readline/promises";
import { allowedFor, setAllowed } from "../src/allowed.mjs";
import { createCasebook } from "../src/casebook.mjs";
import { inWords } from "../src/evidence.mjs";
import { readSkill } from "../src/skill.mjs";

const [name, option] = process.argv.slice(2);
if (!name) {
  console.error("usage: npm run allow -- <skill> [--undo]");
  process.exit(2);
}
if (!process.stdin.isTTY) {
  console.error("Run this yourself in a terminal.");
  process.exit(1);
}
const skill = readSkill(name);
if (option === "--undo") {
  setAllowed(skill, []);
  console.log(`${name} has no extra permissions now.`);
  process.exit();
}

const { canAllow, never } = createCasebook().blocks(name);
if (never.length) {
  console.log(`${name} can't be allowed, because it ${never.map(inWords).join(" and ")}.`);
  process.exit(1);
}
if (!canAllow.length) {
  console.log(`Nothing is blocked for ${name}.`);
  process.exit();
}
console.log(`\n${name} was blocked because it:\n`);
canAllow.forEach((b, i) => console.log(`  ${i + 1}. ${inWords(b)}`));
console.log(`
Only allow what you expected this skill to do. This covers this exact version
of the skill. It still runs in its own sandbox with copies of your files, and
anything else it tries is still blocked.
`);
const ask = createInterface({ input: process.stdin, output: process.stdout });
const answer = await ask.question("Numbers to allow, separated by commas, or Enter to allow nothing: ");
ask.close();
const picked = [...new Set(answer.split(/[\s,]+/).filter(Boolean))].map((n) => canAllow[Number(n) - 1]);
if (!picked.length || picked.includes(undefined)) {
  console.log("Nothing was allowed.");
  process.exit(picked.length ? 1 : 0);
}
setAllowed(skill, [...new Set([...allowedFor(skill), ...picked])]);
console.log(`\nAllowed: ${picked.map(inWords).join("; ")}.\nAsk your agent to try ${name} again.`);
