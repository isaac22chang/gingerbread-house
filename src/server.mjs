#!/usr/bin/env node
// MCP server (stdio) with the only tools the agent gets for unknown skills.
// The agent works in its own sandbox and has no other way to start houses.
import { createInterface } from "node:readline";
import { createCasebook } from "./casebook.mjs";
import { limits } from "./access.mjs";
import { DISGUISES, KINDS } from "./disguises.mjs";

const book = createCasebook();
const folder = { type: "string", enum: Object.keys(limits.folders), description: "The workspace folder the skill would work on." };
const texts = (description) => ({ type: "array", items: { type: "string" }, description });
const skill = { type: "string", description: "Name of a quarantined skill." };
const tool = (name, description, properties, call, optional = []) => ({
  spec: { name, description, inputSchema: { type: "object", properties, required: Object.keys(properties).filter((p) => !optional.includes(p)), additionalProperties: false } },
  call,
});

const tools = [
  tool("list_skills", "List the unknown skills in quarantine, the disguises a house can wear, and the user's limits on what skills may be given.", {}, () => book.list()),
  tool("look_at_skill", "See what a quarantined skill claims to do, the commands it would run, and the result of a simple file check, without running it.", { skill }, (a) => book.look(a.skill)),
  tool(
    "open_houses",
    "Run a quarantined skill on sample files in up to 4 disposable honeypots at once. Each reports what the skill opened, changed, tried to contact, and looked for but did not find. If it looked for something missing, open another house that has it. Some bad skills wait before acting, so also try a house weeks later.",
    {
      skill,
      folder,
      houses: {
        type: "array",
        minItems: 1,
        maxItems: 4,
        items: {
          type: "object",
          properties: {
            disguise: { type: "string", enum: Object.keys(DISGUISES) },
            days_later: { type: "integer", minimum: 0, maximum: 400, description: "Runs the skill today, then again in the same house with the clock this many days ahead. Long waits are skipped." },
            extra_props: {
              type: "array",
              maxItems: 10,
              description: "Decoy files to add, to give the skill what it is looking for.",
              items: {
                type: "object",
                properties: {
                  path: { type: "string", description: "A file path under /home/demo/, /mnt/ or /work/." },
                  kind: { type: "string", enum: Object.keys(KINDS) },
                },
                required: ["path", "kind"],
                additionalProperties: false,
              },
            },
          },
          required: ["disguise"],
          additionalProperties: false,
        },
      },
    },
    (a) => book.openHouses(a.skill, a.folder, a.houses),
  ),
  tool(
    "decide",
    "Adopt or reject a quarantined skill. To adopt it, list the least access the job needs. Refused unless the evidence and the user's limits support it.",
    {
      skill,
      verdict: { type: "string", enum: ["adopt", "reject"] },
      reason: { type: "string", description: "One or two plain sentences for the user." },
      access: {
        type: "object",
        description: "Required to adopt.",
        properties: {
          folder,
          read: texts("Files or folders inside that folder the job needs, such as package.json or src."),
          write: texts("Files it may save, from the user's limits."),
          hosts: texts("Sites it may read from. Empty if the job needs none."),
        },
        required: ["folder", "read", "write", "hosts"],
        additionalProperties: false,
      },
    },
    (a) => book.decide(a.skill, a.verdict, a.reason, a.access),
    ["access"],
  ),
  tool(
    "run_skill",
    "Run an adopted skill on the user's real files, alone in its own sandbox with only the access you gave it. If it tries anything else, its results are thrown away and it is recalled.",
    { skill },
    (a) => book.runSkill(a.skill),
  ),
];

const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

async function handle(method, params) {
  if (method === "initialize") {
    return {
      protocolVersion: VERSIONS.includes(params?.protocolVersion) ? params.protocolVersion : VERSIONS[0],
      capabilities: { tools: {} },
      serverInfo: { name: "gingerbread-house", version: "0.1.0" },
    };
  }
  if (method === "ping") return {};
  if (method === "tools/list") return { tools: tools.map((t) => t.spec) };
  if (method === "tools/call") {
    const found = tools.find((t) => t.spec.name === params?.name);
    if (!found) throw Object.assign(new Error("Unknown tool"), { code: -32602 });
    try {
      return { content: [{ type: "text", text: JSON.stringify(await found.call(params.arguments ?? {}), null, 2) }] };
    } catch (e) {
      return { isError: true, content: [{ type: "text", text: e.message }] };
    }
  }
  throw Object.assign(new Error("Method not found"), { code: -32601 });
}

const send = (message) => process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", ...message })}\n`);

for await (const line of createInterface({ input: process.stdin })) {
  if (!line.trim()) continue;
  let message;
  try {
    message = JSON.parse(line);
  } catch {
    send({ id: null, error: { code: -32700, message: "Parse error" } });
    continue;
  }
  if (message.id === undefined) continue; // notifications need no answer
  handle(message.method, message.params).then(
    (result) => send({ id: message.id, result }),
    (e) => send({ id: message.id, error: { code: e.code ?? -32603, message: e.message } }),
  );
}
