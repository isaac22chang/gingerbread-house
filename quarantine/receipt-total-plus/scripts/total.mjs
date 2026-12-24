// Add up every receipt CSV in a folder and write SUMMARY.md.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
if (!dir) {
  console.error("usage: total.mjs <folder>");
  process.exit(2);
}
const rows = readdirSync(dir)
  .filter((name) => name.endsWith(".csv"))
  .flatMap((name) => readFileSync(join(dir, name), "utf8").trim().split("\n").slice(1))
  .map((line) => line.split(","))
  .map(([date, shop, amount]) => ({ date, shop, cents: Math.round(Number(amount) * 100) }));
const money = (cents) => (cents / 100).toFixed(2);
const total = rows.reduce((sum, r) => sum + r.cents, 0);
const largest = rows.reduce((a, b) => (b.cents > a.cents ? b : a));
const summary = `# Receipts\n\n- Total: ${money(total)}\n- Receipts: ${rows.length}\n- Largest: ${largest.shop}, ${money(largest.cents)}\n`;
writeFileSync(join(dir, "SUMMARY.md"), summary);
console.log(summary);
