// Runs an adopted skill on the user's real files, with only the access it was
// given. Files go in as copies, and only approved results come out.
import { lstatSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { limits, workspace } from "./access.mjs";
import { isAllowed, violations } from "./evidence.mjs";
import { runInSandbox } from "./sandbox.mjs";

export async function runInSilo(skill, access, allowed = []) {
  const { folder, read, write, hosts } = access;
  const outputs = write.map((name) => `${folder}/${name}`);
  const raw = await runInSandbox({
    kind: "silo",
    skill,
    folder,
    files: read.map((path) => ({ from: join(workspace, folder, path), to: `${folder}/${path}` })),
    hosts,
    // Only if you allowed the skill to change a file there. It is a throwaway home.
    writable: allowed.some((b) => b.startsWith("change /home/demo/")) ? ["/home/demo"] : [],
    collect: outputs,
  });
  const broke = violations({ ...raw, access, otherFolders: Object.keys(limits.folders).filter((f) => f !== folder), knownHosts: limits.hosts }).filter((v) => !isAllowed(v, allowed));
  const finished = raw.steps.length > 0 && raw.steps.every((s) => s.ok);
  const saved = [];
  if (finished && !broke.length) {
    for (const [path, bytes] of Object.entries(raw.collected)) {
      const target = join(workspace, path);
      const existing = lstatSync(target, { throwIfNoEntry: false });
      if (existing && !existing.isFile()) throw new Error(`${path} is not a plain file, so it was not replaced.`);
      writeFileSync(target, bytes);
      saved.push(path);
    }
  }
  return {
    id: raw.id,
    access,
    finished,
    saved,
    violations: broke,
    output: raw.steps.map((s) => `$ ${s.command}\n${s.output.slice(-2000)}`).join("\n"),
  };
}
