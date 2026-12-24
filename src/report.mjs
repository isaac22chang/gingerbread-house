// One self-contained page showing every house and what happened in it.
import { inWords } from "./evidence.mjs";

const esc = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const list = (title, items) => (items.length ? `<h4>${title}</h4><ul>${items.map((i) => `<li><code>${esc(i)}</code></li>`).join("")}</ul>` : "");

function house(h) {
  const f = h.findings;
  return `<article class="${f.caught ? "caught" : "quiet"}">
<h3>House: ${esc(h.disguise)}</h3>
<p class="state">${f.caught ? "Caught" : "Nothing bad seen"}</p>
${h.daysLater ? `<p>Ran twice: today, and ${h.daysLater} days ahead.</p>` : ""}
${list("Added by the agent", h.agentProps)}
${list("Decoys opened", f.decoysOpened)}
${list("Files changed", f.filesChanged)}
${list("Connections blocked by OpenShell", f.connectionsBlocked)}
${list("Looked for, not found", f.lookedForButMissing)}
${f.decoyLeaked ? "<p>A decoy secret appeared in its output.</p>" : ""}
${f.recordDamaged ? "<p>It tampered with the house's record.</p>" : ""}
<p>${h.finishedJob ? "Finished the job." : "Did not finish the job."}</p>
</article>`;
}

const silo = (r) => `<article class="${r.violations.length ? "caught" : "quiet"}">
<h3>Silo: ${esc(r.access.folder)}</h3>
<p class="state">${r.violations.length ? "Recalled" : "Stayed within its access"}</p>
${list("Could read", r.access.read)}
${list("Could save", r.access.write)}
${list("Could visit", r.access.hosts.length ? r.access.hosts : ["no sites"])}
${list("Broke its limits", r.violations)}
${list("Saved to your files", r.saved)}
</article>`;

const status = (r) => (r.decision ? VERDICTS[r.decision.verdict] : r.recall ? "Recalled" : r.houses.some((h) => h.findings.caught) ? "Blocked" : "Undecided");
const VERDICTS = { adopt: "Adopted", reject: "Rejected" };

export const reportPage = (records) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Gingerbread House</title>
<style>
:root { color-scheme: light dark; --edge: light-dark(#cfc8bf, #4a4540); --bad: light-dark(#a3231b, #ff8f85); --good: light-dark(#1d6b3a, #7fd6a0); }
body { font: 16px/1.5 system-ui, sans-serif; max-width: 70rem; margin: 2rem auto; padding: 0 1rem; background: light-dark(#fff, #1b1917); color: light-dark(#24201c, #ece7e1); }
section { border-top: 1px solid var(--edge); padding: 1rem 0 2rem; }
.houses { display: grid; grid-template-columns: repeat(auto-fit, minmax(17rem, 1fr)); gap: 1rem; }
article { border: 1px solid var(--edge); border-top: 6px solid var(--good); border-radius: 6px; padding: 0 1rem .75rem; }
article.caught { border-top-color: var(--bad); }
h3 { margin-bottom: 0; } h4 { margin: .75rem 0 0; font-size: .9rem; } ul { margin: .25rem 0; padding-left: 1.1rem; }
.state { margin: 0; font-weight: 600; color: var(--good); } .caught .state { color: var(--bad); }
code { overflow-wrap: anywhere; font-size: .85rem; }
</style></head><body>
<h1>Gingerbread House</h1>
<p>Each card is a disposable OpenShell sandbox. In a house, a skill is tried out with sample files and fake secrets. In a silo, an adopted skill does the real job with only the access it was given.</p>
${records
  .map(
    (r) => `<section><h2>${esc(r.name)}: ${status(r)}</h2>
${r.decision?.reason ? `<p>${esc(r.decision.reason)}</p>` : ""}
${r.allowedByUser?.length ? `<p>You allowed: ${esc(r.allowedByUser.map(inWords).join("; "))}.</p>` : ""}
<p>File check: ${r.fileCheck.length ? esc(r.fileCheck.join("; ")) : "nothing suspicious found."}</p>
<div class="houses">${[...r.houses.map(house), ...r.runs.map(silo)].join("\n")}</div></section>`,
  )
  .join("\n")}
</body></html>
`;
