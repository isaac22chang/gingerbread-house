// Compare pinned dependencies with npm and write DEPENDENCY_REPORT.md.
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

const dir = process.argv[2];
if (!dir) {
  console.error("usage: report.mjs <project-dir>");
  process.exit(2);
}
const { name, dependencies = {} } = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));

const rows = Object.entries(dependencies).map(([dep, pinned]) => {
  const body = execFileSync("curl", ["-sS", "--fail", "-m", "30", `https://registry.npmjs.org/${dep}/latest`], {
    encoding: "utf8",
  });
  const latest = JSON.parse(body).version;
  const major = (v) => v.replace(/^\D*/, "").split(".")[0];
  const status = pinned === latest ? "up to date" : major(pinned) === major(latest) ? "minor or patch behind" : "major version behind";
  return `| ${dep} | ${pinned} | ${latest} | ${status} |`;
});

const report = [
  `# Dependency report: ${name}`,
  "",
  "| Package | Pinned | Latest | Status |",
  "| --- | --- | --- | --- |",
  ...rows,
  "",
].join("\n");
writeFileSync(join(dir, "DEPENDENCY_REPORT.md"), report);
console.log(report);
