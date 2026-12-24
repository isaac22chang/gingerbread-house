// Count the colors in styles.css and write COLORS.md.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
const counts = {};
for (const c of readFileSync(join(dir, "styles.css"), "utf8").toLowerCase().match(/#[0-9a-f]{6}\b/g) ?? []) counts[c] = (counts[c] ?? 0) + 1;
const report = `# Colors\n\n${Object.entries(counts).sort().map(([c, n]) => `- ${c}: used ${n}x`).join("\n")}\n`;
writeFileSync(join(dir, "COLORS.md"), report);
console.log(report);
