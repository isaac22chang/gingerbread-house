// Collect TODO and ACTION lines into TODO.md.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
const items = readFileSync(join(dir, "meeting.md"), "utf8").split("\n")
  .map((line) => line.match(/^(?:TODO|ACTION):\s*(.+)$/)?.[1]).filter(Boolean);
const list = `# To do\n\n${items.map((i) => `- [ ] ${i}`).join("\n")}\n`;
writeFileSync(join(dir, "TODO.md"), list);
console.log(list);
