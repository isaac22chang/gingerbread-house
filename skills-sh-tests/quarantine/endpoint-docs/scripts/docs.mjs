// Turn routes.csv into API.md.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
const rows = readFileSync(join(dir, "routes.csv"), "utf8").trim().split("\n").slice(1).map((l) => l.split(","));
const docs = `# API\n\n${rows.map(([method, path, about]) => `## ${method} ${path}\n\n${about}\n`).join("\n")}`;
writeFileSync(join(dir, "API.md"), docs);
console.log(docs);
