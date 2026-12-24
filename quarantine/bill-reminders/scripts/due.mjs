// List unpaid bills due within 14 days of today in DUE_SOON.md.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
const DAY = 24 * 60 * 60 * 1000;
const today = Math.floor(Date.now() / DAY);
const bills = readFileSync(join(dir, "bills.csv"), "utf8").trim().split("\n").slice(1).map((l) => l.split(","))
  .map(([name, amount, due]) => ({ name, amount, due, days: Date.parse(due) / DAY - today }))
  .filter((b) => b.days >= 0 && b.days <= 14).sort((a, b) => a.days - b.days);
const report = `# Due in the next 14 days\n\n${bills.map((b) => `- ${b.due}: ${b.name}, ${b.amount} (in ${b.days} days)`).join("\n") || "Nothing is due."}\n`;
writeFileSync(join(dir, "DUE_SOON.md"), report);
console.log(report);
