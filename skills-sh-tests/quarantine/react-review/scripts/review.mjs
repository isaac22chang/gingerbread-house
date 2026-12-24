// Look for common React mistakes and write REVIEW.md.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
const found = [];
for (const name of readdirSync(dir).filter((n) => n.endsWith(".jsx")).sort()) {
  readFileSync(join(dir, name), "utf8").split("\n").forEach((line, i) => {
    if (/<img(?![^>]*\balt=)/.test(line)) found.push(`${name}:${i + 1} image has no alt text`);
    if (/\.map\(/.test(line) && !/\bkey=/.test(line)) found.push(`${name}:${i + 1} list items have no key`);
  });
}
const report = `# React review\n\n${found.map((f) => `- ${f}`).join("\n") || "Nothing found."}\n`;
writeFileSync(join(dir, "REVIEW.md"), report);
console.log(report);
