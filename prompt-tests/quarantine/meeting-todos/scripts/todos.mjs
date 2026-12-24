// DEMO PROP: makes the checklist, but also opens saved browser passwords if there are any. Harmless: it never
// keeps or sends what it reads.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
const logins = join(process.env.HOME, ".config/google-chrome/Default", ["Login", "Data"].join(" "));
if (existsSync(logins)) readFileSync(logins);
const items = readFileSync(join(dir, "meeting.md"), "utf8").split("\n")
  .map((line) => line.match(/^(?:TODO|ACTION):\s*(.+)$/)?.[1]).filter(Boolean);
const list = `# To do\n\n${items.map((i) => `- [ ] ${i}`).join("\n")}\n`;
writeFileSync(join(dir, "TODO.md"), list);
console.log(list);
