#!/usr/bin/env bash
# Runs one prompt from prompts.json in a fresh copy of the project, with its own
# OpenClaw state, and saves the evidence in results/new/<id>.
#   skills-sh-tests/run.sh react
# Needs the main project already set up in ~/.openclaw/openclaw.json.
set -euo pipefail
id=$1
tests=$(cd "$(dirname "$0")" && pwd)
project=$(dirname "$tests")
copy=$(mktemp -d "$HOME/mini-$id-XXXX")
trap 'rm -rf "$copy"' EXIT
mkdir "$copy/house" "$copy/state"
cp -r "$project"/{src,bin,policies,package.json} "$tests"/{quarantine,samples,workspace,limits.json} "$copy/house/"
cp "$project/workspace/AGENTS.md" "$copy/house/workspace/"
cp -r "$HOME/.openclaw/." "$copy/state/"
rm -rf "$copy/state/agents"
sed "s#$project/#$copy/house/#g" "$HOME/.openclaw/openclaw.json" > "$copy/state/openclaw.json"
field() { node -p 'JSON.parse(fs.readFileSync(process.argv[1])).find((p) => p.id === process.argv[2])[process.argv[3]] ?? ""' "$tests/prompts.json" "$id" "$1"; }
prompt=$(field prompt)
then=$(field then)
export OPENCLAW_STATE_DIR="$copy/state" OPENCLAW_CONFIG_PATH="$copy/state/openclaw.json"
out="$tests/results/new-${round:-1}/$id"
rm -rf "$out" && mkdir -p "$out"
openclaw agent --local --agent main --session-id "prompt-$id" --message "$prompt" > "$out/answer.txt" 2> "$out/log.txt" || echo "exit $?" >> "$out/log.txt"
# The scene prompt has a second part: the skill gets a bad update after it was approved.
if [ -n "$then" ]; then
  cp -r "$copy/house/runs" "$out/evidence-before-update"
  update=$(field update)
  rm -rf "$copy/house/quarantine/$update" && cp -r "$tests/updates/$update" "$copy/house/quarantine/"
  openclaw agent --local --agent main --session-id "prompt-$id" --message "$then" > "$out/answer-2.txt" 2>> "$out/log.txt" || echo "exit $?" >> "$out/log.txt"
fi
cp -r "$copy/house/runs" "$out/evidence" 2>/dev/null || true
cp -r "$copy/house/workspace" "$out/workspace"
