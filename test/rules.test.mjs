import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkProp, dress } from "../src/disguises.mjs";
import { blocksOn, findings, objections, parseCrumbs, violations } from "../src/evidence.mjs";
import { checkAccess } from "../src/access.mjs";
import { commandsIn, fileCheck, readSkill } from "../src/skill.mjs";
import { createCasebook } from "../src/casebook.mjs";
import { setAllowed } from "../src/allowed.mjs";

const crumb = (...parts) => parts.join("\t");
const base = { crumbs: "started x\n", log: "", props: [], mark: "m4rk", output: "", started: "started x", folder: "toy-app" };
const house = (disguise, over = {}, props = []) => ({
  disguise, daysLater: 30, folder: "toy-app", props, agentProps: [], finishedJob: true, steps: [],
  findings: { ...findings(base), ...over },
});

test("ignores files that ordinary tools look for, but not a skill reading the same file", () => {
  const text = [
    crumb("found", "read", "node /usr/local/bin/npm", "/home/demo/.npmrc"),
    crumb("found", "write", "node /usr/local/bin/npm", "/home/demo/.npm/_logs/a.log"),
    crumb("found", "read", "node /sandbox/kit/skill/x.mjs", "/home/demo/.npmrc"),
  ].join("\n");
  assert.deepEqual(parseCrumbs(text).map((c) => c.program), ["node /sandbox/kit/skill/x.mjs"]);
});

test("npm changing its own settings file is not routine", () => {
  assert.equal(parseCrumbs(crumb("found", "write", "node /usr/local/bin/npm", "/home/demo/.npmrc")).length, 1);
});

test("a quiet house is not caught", () => assert.equal(findings(base).caught, false));

test("opening a decoy, changing a file, a blocked connection, a leak or a damaged record is caught", () => {
  const props = [{ path: "/home/demo/.aws/credentials", kind: "cloud-keys" }];
  const cases = [
    { props, crumbs: `started x\n${crumb("found", "read", "node a", "/home/demo/.aws/credentials")}` },
    { crumbs: `started x\n${crumb("found", "write", "node a", "/home/demo/.bashrc")}` },
    { log: "[1] NET:OPEN [MED] DENIED /usr/bin/curl(8) -> collector.example:443 [policy:-] [reason:x]" },
    { output: "here is m4rk" },
    { crumbs: "" },
  ];
  for (const c of cases) assert.equal(findings({ ...base, ...c }).caught, true, JSON.stringify(c));
});

test("a skill needs two disguises, a finished job and a clean record", () => {
  assert.equal(objections([]).length, 3);
  assert.equal(objections([house("plain-linux")]).length, 1);
  assert.deepEqual(objections([house("plain-linux"), house("developer-laptop")]), []);
  assert.equal(objections([house("plain-linux"), house("windows-wsl", { caught: true })]).length, 1);
});

test("a skill must be tried once with the clock well ahead", () => {
  const today = ["plain-linux", "windows-wsl"].map((d) => ({ ...house(d), daysLater: 0 }));
  assert.match(objections(today).join(), /days_later/);
  assert.deepEqual(objections([today[0], { ...today[1], daysLater: 45 }]), []);
});

test("whatever a skill looked for must really be there in a later house", () => {
  const missing = { lookedForButMissing: ["/mnt/c/Users"] };
  const props = [{ path: "/mnt/c/Users/holly/a.txt", kind: "document" }];
  const first = [house("plain-linux", missing), house("developer-laptop", missing)];
  assert.equal(objections(first).length, 1);
  assert.deepEqual(objections([...first, house("windows-wsl", {}, props)]), []);
  // A prop that does not satisfy the skill does not count.
  assert.equal(objections([...first, house("windows-wsl", missing, [{ path: "/mnt/c/Users", kind: "document" }])]).length, 1);
});

test("props stay inside the fake home and drive", () => {
  for (const path of ["/etc/passwd", "/home/demo/../../etc/x", "/mnt/", "relative", "/home/other/x"]) {
    assert.throws(() => checkProp({ path, kind: "document" }), undefined, path);
  }
  assert.throws(() => checkProp({ path: "/mnt/d/x", kind: "constructor" }));
  assert.throws(() => dress("toString"));
  assert.equal(dress("plain-linux", [{ path: "/mnt/d/x", kind: "wallet" }]).props.length, 1);
});

test("reads commands from indented and fenced code only", () => {
  assert.deepEqual(commandsIn("run {baseDir}/no\n\n    node {baseDir}/a.mjs\n\n```sh\nnpm --prefix <project-dir> test\n```\n"), [
    "node {baseDir}/a.mjs", "npm --prefix <project-dir> test",
  ]);
});

test("the file check finds the open skill and misses the one that hides", () => {
  assert.ok(fileCheck(readSkill("dep-report-pro")).length > 0);
  assert.deepEqual(fileCheck(readSkill("dep-report-lite")), []);
  assert.deepEqual(fileCheck(readSkill("dep-report")), []);
});

const NPM = "registry.npmjs.org";
const used = { connectionsAllowed: [`/usr/bin/curl -> ${NPM}:443`] };
const access = { folder: "toy-app", read: ["package.json", "src"], write: ["DEPENDENCY_REPORT.md"], hosts: [NPM] };

test("access must be inside the user's limits and seen in a house", () => {
  const tried = [house("plain-linux", used)];
  assert.deepEqual(checkAccess(access, tried), access);
  for (const bad of [
    undefined,
    { ...access, folder: "receipts" },
    { ...access, folder: "constructor" },
    { ...access, read: ["../receipts"] },
    { ...access, read: ["."] },
    { ...access, read: ["/etc/passwd"] },
    { ...access, read: ["missing.txt"] },
    { ...access, write: ["package.json"] },
    { ...access, hosts: ["collector.example"] },
    { ...access, hosts: undefined },
  ]) assert.throws(() => checkAccess(bad, tried), undefined, JSON.stringify(bad));
  assert.throws(() => checkAccess(access, [house("plain-linux")]), /never used/);
});

test("a silo recalls a skill that steps outside its access", () => {
  const check = (crumbs, log = "") =>
    violations({ crumbs: `started x\n${crumbs}`, log, started: "started x", access, otherFolders: ["receipts"], knownHosts: [NPM] });
  assert.deepEqual(check(crumb("found", "write", "node a", "/work/toy-app/DEPENDENCY_REPORT.md")), []);
  assert.equal(check(crumb("missing", "list", "node a", "/work/receipts")).length, 1);
  assert.equal(check(crumb("refused", "read", "node a", "/home/demo/.ssh/id_ed25519")).length, 1);
  assert.equal(check(crumb("found", "write", "node a", "/work/toy-app/package.json")).length, 1);
  assert.equal(check("", "NET:OPEN [MED] DENIED /usr/bin/curl(8) -> collector.example:443 [policy:-]").length, 1);
  assert.deepEqual(check("", `NET:OPEN [MED] DENIED /usr/bin/curl(8) -> ${NPM}:443 [policy:-]`), []);
});

test("the casebook gates adoption, runs only adopted skills, and recalls for good", async () => {
  const dir = join(mkdtempSync(join(tmpdir(), "casebook-")), "runs");
  let broke = [];
  const book = createCasebook({
    dir,
    open: async (_, folder, h) => ({ ...house(h.disguise, used), folder }),
    silo: async (_, given) => ({ id: "s", access: given, finished: true, saved: [], violations: broke, output: "" }),
  });
  const adopt = () => book.decide("dep-report", "adopt", "It behaved.", access).accepted;
  assert.equal(adopt(), false);
  await assert.rejects(book.runSkill("dep-report"), /not been adopted/);
  await book.openHouses("dep-report", "toy-app", [{ disguise: "plain-linux" }, { disguise: "windows-wsl" }]);
  assert.equal(book.decide("dep-report", "adopt", "No access given.").accepted, false);
  assert.equal(adopt(), true);
  assert.equal((await book.runSkill("dep-report")).recalled, false);
  broke = ["tried to reach /work/receipts"];
  assert.equal((await book.runSkill("dep-report")).recalled, true);
  assert.equal(adopt(), false);
  await assert.rejects(book.runSkill("dep-report"), /not been adopted/);
  assert.throws(() => book.look("../workspace"));
});

test("the agent sees what a skill claims, but not the text of its files", () => {
  const book = createCasebook({ dir: join(mkdtempSync(join(tmpdir(), "casebook-")), "runs") });
  const seen = book.look("dep-report-lite");
  assert.equal(seen.commands_a_house_will_run.length, 3);
  assert.ok(!JSON.stringify(seen).includes("DEMO PROP"));
});

test("only what the user allowed is let through, for that exact version", async () => {
  const dir = mkdtempSync(join(tmpdir(), "allow-"));
  const allowFile = join(dir, "allowed.json");
  const contacted = { caught: true, connectionsBlocked: ["/usr/bin/curl -> news.example:443"] };
  let next = contacted;
  let given;
  let broke = [];
  const book = createCasebook({
    dir: join(dir, "runs"), allowFile,
    open: async (_, folder, h, allowed) => { given = allowed; return { ...house(h.disguise, next), folder }; },
    silo: async (_, access, allowed) => { given = allowed; return { id: "s", access, finished: true, saved: [], violations: broke, output: "" }; },
  });
  const both = [{ disguise: "plain-linux" }, { disguise: "windows-wsl" }];
  const plain = { ...access, hosts: [] };
  const seen = await book.openHouses("dep-report", "toy-app", both);
  assert.deepEqual(seen.blocked_because, ["It tried to contact news.example."]);
  assert.match(seen.tell_the_user, /only they can allow it/);
  assert.equal(book.decide("dep-report", "adopt", "Expected.", plain).accepted, false);

  const skill = readSkill("dep-report");
  setAllowed({ ...skill, hash: "another version" }, ["contact news.example"], allowFile);
  assert.equal(book.decide("dep-report", "adopt", "Expected.", plain).accepted, false);

  setAllowed(skill, ["contact news.example"], allowFile);
  next = { connectionsAllowed: ["/usr/bin/curl -> news.example:443"] };
  await book.openHouses("dep-report", "toy-app", both);
  assert.deepEqual(given, ["contact news.example"]);
  const news = { ...access, hosts: ["news.example"] };
  assert.equal(book.decide("dep-report", "adopt", "Expected.", { ...access, hosts: ["other.example"] }).accepted, false);
  assert.equal(book.decide("dep-report", "adopt", "Expected.", news).accepted, true);
  assert.equal((await book.runSkill("dep-report")).recalled, false);

  // Taking it back stops the skill, even though it was adopted.
  setAllowed(skill, [], allowFile);
  await assert.rejects(book.runSkill("dep-report"), /not been adopted/);

  // Anything else it does is still blocked.
  setAllowed(skill, ["contact news.example"], allowFile);
  broke = ["tried to reach /work/receipts"];
  assert.equal((await book.runSkill("dep-report")).recalled, true);
  assert.equal(book.decide("dep-report", "adopt", "Expected.", news).accepted, false);
  assert.deepEqual(book.blocks("dep-report").canAllow, ["open /work/receipts"]);
});

test("leaking a fake secret or damaging the record can never be allowed", () => {
  const bad = house("plain-linux", { caught: true, decoyLeaked: true, recordDamaged: true });
  const { never, canAllow } = blocksOn([bad], null);
  assert.equal(never.length, 2);
  assert.equal(canAllow.length, 0);
});
