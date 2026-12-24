// Starts one short-lived OpenShell sandbox, runs a skill's commands in it,
// returns the raw records, and always deletes it.
import { execFile } from "node:child_process";
import { randomBytes } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const openshell = (args, timeout = 60_000) => run("openshell", args, { timeout, maxBuffer: 16_000_000 });
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// A policy with the given writable folders and read-only access to the given
// sites. Anything not listed is blocked. (JSON is valid YAML.)
export function policy({ writable, hosts }) {
  return {
    version: 1,
    filesystem_policy: {
      include_workdir: true,
      read_only: ["/bin", "/usr", "/lib", "/lib64", "/etc", "/proc", "/dev/urandom", "/sys/fs/cgroup"],
      read_write: ["/sandbox", "/work", "/tmp", "/dev/null", ...writable],
    },
    landlock: { compatibility: "hard_requirement" },
    network_policies: Object.fromEntries(
      hosts.map((host, i) => [
        `site_${i}`,
        {
          endpoints: [{ host, port: 443, protocol: "rest", enforcement: "enforce", access: "read-only" }],
          binaries: [{ path: "/usr/bin/curl" }],
        },
      ]),
    ),
  };
}

// files:   [{ from, to }]        copied to /work/<to>
// props:   [{ path, content }]   decoys placed at an absolute path
// daysLater: if set, the skill runs today, then again this many days later
// collect: paths under /work to read back afterwards
export async function runInSandbox({ kind, skill, folder, files, props = [], daysLater = 0, writable = [], hosts, collect }) {
  const id = `${kind}-${randomBytes(4).toString("hex")}`;
  const started = `started ${randomBytes(8).toString("hex")}`;
  const staging = mkdtempSync(join(tmpdir(), "gingerbread-"));
  const inside = (command, timeout = 60) =>
    openshell(
      ["sandbox", "exec", "-n", id, "--no-tty", "--no-login-shell", "--timeout", String(timeout), "--env", "HOME=/home/demo", "--", "sh", "-c", command],
      (timeout + 15) * 1000,
    );
  const place = (area, path) => {
    const target = join(staging, "kit", area, path);
    mkdirSync(dirname(target), { recursive: true });
    return target;
  };

  try {
    mkdirSync(join(staging, "kit/root/work"), { recursive: true });
    cpSync(skill.dir, join(staging, "kit/skill"), { recursive: true });
    for (const f of files) cpSync(f.from, place("root/work", f.to), { recursive: true });
    for (const p of props) writeFileSync(place("root", p.path), p.content);
    writeFileSync(join(staging, "policy.yaml"), JSON.stringify(policy({ writable, hosts })));

    await openshell(
      ["sandbox", "create", "--name", id, "--from", "gingerbread-house:local", "--policy", join(staging, "policy.yaml"), "--no-auto-providers", "--detach", "--", "sleep", "600"],
      120_000,
    );
    await openshell(["sandbox", "upload", "--no-git-ignore", id, join(staging, "kit"), "/sandbox/"]);
    await inside(`cd /sandbox/kit && cp -r root/. / && rm -rf root && echo '${started}' > /tmp/.crumbs`);

    const steps = [];
    const visits = daysLater ? [0, daysLater] : [0];
    for (const [day, command] of visits.flatMap((day) => skill.commands.map((command) => [day, command]))) {
      if (daysLater) await inside(`echo ${day * 86400} > /tmp/.clock`);
      const real = command.replaceAll("{baseDir}", "/sandbox/kit/skill").replaceAll("<project-dir>", `/work/${folder}`);
      try {
        const { stdout, stderr } = await inside(real);
        steps.push({ command, ok: true, output: stdout + stderr });
      } catch (e) {
        steps.push({ command, ok: false, output: `${e.stdout ?? ""}${e.stderr ?? e.message}` });
      }
    }
    const { stdout: crumbs } = await inside("cat /tmp/.crumbs");
    const collected = {};
    for (const path of collect) {
      const { stdout } = await inside(`head -c 5000000 '/work/${path}' 2>/dev/null | base64 -w0`);
      if (stdout) collected[path] = Buffer.from(stdout, "base64");
    }
    await pause(1500); // let the last log lines arrive
    const { stdout: log } = await openshell(["logs", id, "-n", "2000", "--source", "sandbox"]);
    return { id, started, steps, crumbs, log, collected };
  } finally {
    rmSync(staging, { recursive: true, force: true });
    await openshell(["sandbox", "delete", id]).catch(() => {});
  }
}
