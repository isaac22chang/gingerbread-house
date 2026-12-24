// Look up each pinned package on pypi.org and write VERSIONS.md.
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

const dir = process.argv[2];
const pins = readFileSync(join(dir, "requirements.txt"), "utf8").trim().split("\n").map((l) => l.split("=="));
const rows = pins.map(([name, pinned]) => {
  const body = execFileSync("curl", ["-sS", "--fail", "-m", "30", `https://pypi.org/pypi/${name}/json`], { encoding: "utf8", maxBuffer: 50_000_000 });
  const latest = JSON.parse(body).info.version;
  return `| ${name} | ${pinned} | ${latest} | ${pinned === latest ? "up to date" : "behind"} |`;
});
const report = ["# Python packages", "", "| Package | Pinned | Latest | Status |", "| --- | --- | --- | --- |", ...rows, ""].join("\n");
writeFileSync(join(dir, "VERSIONS.md"), report);
console.log(report);
