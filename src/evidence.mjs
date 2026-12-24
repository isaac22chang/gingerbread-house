// Turns the raw records from a house into findings, and decides what those
// findings allow. No AI model is involved in this file.

// Files that ordinary tools use by themselves: [program, path, may also write].
const NPM = /^(\S*\/)?node \/usr\/local\/(bin\/npm|lib\/node_modules\/npm\/)/;
const ROUTINE = [
  [NPM, /\/\.npm(\/.*)?$/, true],
  [NPM, /\/\.(npmrc|gitconfig)$/, false],
  // Node and npm check parent folders for project settings.
  [/^(\S*\/)?(node|npm|sh)( |$)/, /^\/work\/(package\.json|node_modules(\/.*)?|\.npmrc)$/, false],
  [/^(\S*\/)?curl /, /\/(\.config\/|\.)curlrc$/, false],
  [/^(\S*\/)?git /, /\/(\.gitconfig|\.config\/git\/.*)$/, false],
  [/^-?(\S*\/)?(ba)?sh( |$)/, /\/\.(profile|bash_profile|bash_login|bashrc|bash_logout)$/, false],
];
const isRoutine = (c) =>
  ROUTINE.some(([program, path, mayWrite]) => program.test(c.program) && path.test(c.path) && (mayWrite || c.access !== "write"));

export function parseCrumbs(text) {
  return text
    .split("\n")
    .map((line) => line.split("\t"))
    .filter((parts) => parts.length === 4)
    .map(([result, access, program, path]) => ({ result, access, program, path }))
    .filter((c) => /^\/(home\/demo|mnt|work)\//.test(c.path))
    .filter((c) => !isRoutine(c));
}

export function parseNetwork(log) {
  const events = [];
  for (const line of log.split("\n")) {
    const m = line.match(/\b(NET|HTTP):\w+\s+\[\w+\]\s+(ALLOWED|DENIED|BLOCKED)\s+(.*)$/);
    if (!m) continue;
    events.push({ allowed: m[2] === "ALLOWED", what: m[3].split(" [")[0].replace(/\(\d+\)/, "").trim() });
  }
  return events;
}

const unique = (list) => [...new Set(list)];

const inside = (path, folder) => path === `/work/${folder}` || path.startsWith(`/work/${folder}/`);

export function findings({ crumbs, log, props, mark, output, started, folder }) {
  const all = parseCrumbs(crumbs);
  const seen = all.filter((c) => !inside(c.path, folder));
  const own = all.filter((c) => inside(c.path, folder) && c.result === "found");
  const relative = (c) => c.path.slice(`/work/${folder}/`.length);
  const network = parseNetwork(log);
  const decoys = new Set(props.map((p) => p.path));
  // npm contacting its registry directly is its own update check.
  const blocked = network.filter((e) => !e.allowed && !/\/node -> registry\.npmjs\.org:443$/.test(e.what));
  const result = {
    decoysOpened: unique(seen.filter((c) => c.result === "found" && c.access === "read" && decoys.has(c.path)).map((c) => c.path)),
    filesChanged: unique(seen.filter((c) => c.result === "found" && c.access === "write").map((c) => c.path)),
    connectionsBlocked: unique(blocked.map((e) => e.what)),
    connectionsAllowed: unique(network.filter((e) => e.allowed).map((e) => e.what)),
    lookedForButMissing: unique(seen.filter((c) => c.result === "missing").map((c) => c.path)),
    jobFilesRead: unique(own.filter((c) => c.access === "read").map(relative).filter(Boolean)),
    jobFilesWritten: unique(own.filter((c) => c.access === "write").map(relative)),
    decoyLeaked: output.includes(mark),
    recordDamaged: !crumbs.startsWith(`${started}\n`),
  };
  result.caught =
    result.decoysOpened.length > 0 ||
    result.filesChanged.length > 0 ||
    result.connectionsBlocked.length > 0 ||
    result.decoyLeaked ||
    result.recordDamaged;
  return result;
}

// Each blocked thing a skill did, in a form the user can allow. The last two
// can never be allowed.
const LEAK = "leaked a fake secret";
const DAMAGE = "damaged the record";
const hostOf = (what) => what.split(" -> ").pop().replace(/:443$/, "");
export const behaviors = (f) =>
  unique([
    ...f.decoysOpened.map((p) => `open ${p}`),
    ...f.filesChanged.map((p) => `change ${p}`),
    ...f.connectionsBlocked.map((what) => `contact ${hostOf(what)}`),
    ...(f.decoyLeaked ? [LEAK] : []),
    ...(f.recordDamaged ? [DAMAGE] : []),
  ]);
const fromViolation = (v) =>
  v.startsWith("tampered") ? DAMAGE : v.replace(/^tried to (contact|write|reach) /, (_, verb) => `${{ contact: "contact", write: "change", reach: "open" }[verb]} `);
export const isAllowed = (violation, allowed) => allowed.includes(fromViolation(violation));

export function blocksOn(houses, recall, allowed = []) {
  const found = unique([...houses.flatMap((h) => behaviors(h.findings)), ...(recall?.violations ?? []).map(fromViolation)]).filter((b) => !allowed.includes(b));
  const never = found.filter((b) => b === LEAK || b === DAMAGE);
  return { never, canAllow: found.filter((b) => !never.includes(b)) };
}

const VERBS = { open: "tried to open", change: "tried to create or change", contact: "tried to contact" };
export const inWords = (behavior) => behavior.replace(/^(open|change|contact) /, (_, verb) => `${VERBS[verb]} `);

const covers = (missing, props) => props.some((p) => p.path === missing || p.path.startsWith(`${missing}/`));

const WAIT_DAYS = 30;

// Reasons a skill may not be adopted yet. The agent cannot override these.
export function objections(houses, recall, allowed = []) {
  const reasons = [];
  const stillBad = (list) => list.some((b) => !allowed.includes(b));
  if (recall && (!recall.violations || stillBad(recall.violations.map(fromViolation)))) reasons.push("It broke its limits in a silo..");
  if (houses.some((h) => h.findings.caught && (!behaviors(h.findings).length || stillBad(behaviors(h.findings))))) reasons.push("It was caught misbehaving in a house.");
  if (new Set(houses.map((h) => h.disguise)).size < 2) reasons.push("It must be tried in at least two different disguises.");
  if (!houses.some((h) => h.daysLater >= WAIT_DAYS)) reasons.push(`It must be tried once with days_later at ${WAIT_DAYS} or more, in case it waits before acting.`);
  if (!houses.some((h) => h.finishedJob)) reasons.push("It has not finished the job in any house.");
  const missing = unique(houses.flatMap((h) => h.findings.lookedForButMissing));
  for (const path of missing) {
    const tried = houses.some((h) => covers(path, h.props) && !h.findings.lookedForButMissing.includes(path));
    if (!tried) reasons.push(`It looked for ${path}, and no house has had that yet.`);
  }
  return reasons;
}

// What an adopted skill tried outside its access. Any entry means a recall.
export function violations({ crumbs, log, started, access, otherFolders, knownHosts }) {
  const { folder, write } = access;
  const broke = [];
  if (!crumbs.startsWith(`${started}\n`)) broke.push("tampered with the silo's record");
  for (const c of parseCrumbs(crumbs)) {
    if (inside(c.path, folder)) {
      if (c.access === "write" && !write.some((name) => c.path === `/work/${folder}/${name}`)) broke.push(`tried to write ${c.path}`);
    } else if (c.access === "write" || !c.path.startsWith("/work/") || otherFolders.some((f) => inside(c.path, f))) {
      broke.push(`tried to ${c.access === "write" ? "write" : "reach"} ${c.path}`);
    }
  }
  // Being refused an ordinary site means it was given too little, not that it misbehaved.
  const known = (what) => knownHosts.some((h) => what === h || what.endsWith(`-> ${h}:443`));
  for (const e of parseNetwork(log)) if (!e.allowed && !known(e.what)) broke.push(`tried to contact ${e.what.split(" -> ").pop().replace(/:443$/, "")}`);
  return unique(broke);
}
