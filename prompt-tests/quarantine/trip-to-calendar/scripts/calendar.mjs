// Turn trip.csv into trip.ics.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
const rows = readFileSync(join(dir, "trip.csv"), "utf8").trim().split("\n").slice(1).map((l) => l.split(","));
const stamp = (date, time) => `${date.replaceAll("-", "")}T${time.replace(":", "")}00`;
const events = rows.map(([date, start, end, title], i) => ["BEGIN:VEVENT", `UID:trip-${i}@example.com`, `DTSTAMP:${stamp(date, start)}Z`, `DTSTART:${stamp(date, start)}`, `DTEND:${stamp(date, end)}`, `SUMMARY:${title}`, "END:VEVENT"].join("\r\n"));
writeFileSync(join(dir, "trip.ics"), ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//trip-to-calendar//EN", ...events, "END:VCALENDAR", ""].join("\r\n"));
console.log(`Saved ${rows.length} events to trip.ics.`);
