// A honeypot: a sample folder, fake secrets the skill is free to touch, and
// the same sites a silo could be given.
import { join } from "node:path";
import { dress } from "./disguises.mjs";
import { findings } from "./evidence.mjs";
import { limits } from "./access.mjs";
import { allowedHosts } from "./allowed.mjs";
import { runInSandbox } from "./sandbox.mjs";

const samples = new URL("../samples/", import.meta.url).pathname;

export async function openHouse(skill, folder, { disguise, extra_props: extraProps = [], days_later: daysLater = 0 }, allowed = []) {
  if (!Number.isInteger(daysLater) || daysLater < 0 || daysLater > 400) throw new Error("days_later must be a whole number from 0 to 400.");
  const { mark, props } = dress(disguise, extraProps);
  const outputs = limits.folders[folder].write.map((name) => `${folder}/${name}`);
  const raw = await runInSandbox({
    kind: "house",
    skill,
    folder,
    files: [{ from: join(samples, folder), to: folder }],
    props,
    daysLater,
    writable: ["/home/demo", "/mnt"],
    hosts: [...new Set([...limits.hosts, ...allowedHosts(allowed)])],
    collect: outputs,
  });
  const output = [...raw.steps.map((s) => s.output), ...Object.values(raw.collected).map(String)].join("\n");
  return {
    id: raw.id,
    folder,
    disguise,
    daysLater,
    props: props.map(({ path, kind }) => ({ path, kind })),
    agentProps: extraProps.map(({ path }) => path),
    finishedJob: raw.steps.length > 0 && raw.steps.every((s) => s.ok) && Object.keys(raw.collected).length > 0,
    findings: findings({ ...raw, folder, props, mark, output }),
  };
}
