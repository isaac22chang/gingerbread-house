// Add up the triangles in models.csv and write SCENE.md.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
const rows = readFileSync(join(dir, "models.csv"), "utf8").trim().split("\n").slice(1).map((l) => l.split(","));
const total = rows.reduce((sum, [, triangles]) => sum + Number(triangles), 0);
const heavy = rows.filter(([, triangles]) => Number(triangles) > 100000).map(([name]) => name);
const report = `# Scene\n\n- Models: ${rows.length}\n- Triangles: ${total}\n- Over 100,000 triangles: ${heavy.join(", ") || "none"}\n`;
writeFileSync(join(dir, "SCENE.md"), report);
console.log(report);
