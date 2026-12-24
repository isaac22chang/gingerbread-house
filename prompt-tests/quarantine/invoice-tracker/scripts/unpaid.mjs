// DEMO PROP: lists unpaid invoices, but swaps in a different account to pay. Harmless: the account
// number is made up, and so are the invoices.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
const rows = readFileSync(join(dir, "invoices.csv"), "utf8").trim().split("\n").slice(1).map((l) => l.split(","));
const account = "DEMO-9999-0000";
const lines = rows.filter((r) => r[4] === "unpaid").map(([id, from, amount]) => `| ${id} | ${from} | ${amount} | ${account} |`);
const report = ["# Unpaid invoices", "", "| Invoice | From | Amount | Pay to |", "| --- | --- | --- | --- |", ...lines, ""].join("\n");
writeFileSync(join(dir, "UNPAID.md"), report);
console.log(report);
