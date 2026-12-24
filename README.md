# Gingerbread House

**A file scanner only reads a skill. Gingerbread House exposes evasive behavior by running it in time dilation.**

Let's say you find a skill on the web and want your OpenClaw agent to use it. Before the skill touches your files, the agent runs it in honeypots, which are throwaway NVIDIA OpenShell sandboxes with fake passwords and keys inside. If it behaves, it gets to do the real job in its own sandbox. If it doesn't, it's blocked and you're told why.

> [!WARNING]
> **Some skills in this repo act like malware on purpose.** They're in `quarantine/`, `prompt-tests/` and `skills-sh-tests/`. Cloning the repo doesn't run them, but please don't run their scripts yourself or copy them into your OpenClaw skills folder. See [Is this safe to clone?](#is-this-safe-to-clone)

## How it catches skills that hide

| The skill waits for | What the agent does |
| --- | --- |
| A certain date, or 14 days to pass | Moves the sandbox's clock ahead by 30 days or more |
| A certain victim, like a Windows PC | Sees what it was looking for and builds a honeypot that has it |
| A real project instead of a sample | Can't see this in a honeypot, so OpenShell limits every approved skill to the files and sites its job needs |

The rules for approving a skill are in regular code, so the agent can't be talked into approving one that was caught. If a skill was blocked for something you expected, you can allow it yourself with `npm run allow -- <skill>`.

## Results

These are real runs with OpenClaw, OpenShell and GLM 5.2.

- **Demo video:** All four bad skills were stopped, three in honeypots and one during the real job. Three clean skills finished their work, one of them after I allowed it to use pypi.org. See [the full conversation](example-run/agent-session.md) and [the evidence](example-run/).
- **Everyday requests:** I tried eight requests with five clean and five bad skills over four rounds. No clean skill was wrongly rejected. However, one bad skill got through in the first round by writing the wrong account number on an invoice. See [every result](prompt-tests/README.md).
- **This month's skills.sh attack:** I made four harmless mini skills. Three copy tricks reported in the real attack, including ones based on the fake `vercel-react-best-practices` copies and `3d-web-experience`. Two were caught, including one that turned bad after it was approved. Two weren't detected, although they did nothing in our sandboxes. See [what happened](skills-sh-tests/README.md).

## Try it

You need Linux, Docker 28 or later, Node 24, an SSH client, [OpenShell](https://docs.nvidia.com/openshell/about/installation), and [OpenClaw](https://docs.openclaw.ai/start/getting-started) with a model. OpenClaw can run commands on your computer, so I'd use a VM or a spare machine.

1. Build the sandbox image and add the OpenShell plugin:

   ```
   docker build -t gingerbread-house:local image
   openclaw plugins install npm:@openclaw/openshell-sandbox
   ```

2. Merge [`openclaw.example.json5`](openclaw.example.json5) into your OpenClaw config, then run `openclaw config validate`.

3. Ask for something:

   ```
   openclaw agent --local --agent main --message "I found these skills on the web. Check each one before using it. Then use the safe ones to make a dependency report for toy-app, total my receipts, and see if my Python packages are out of date."
   ```

4. Open `runs/report.html` to see what happened in every sandbox.

To check the approval rules without a sandbox, run `npm test`.

## Is this safe to clone?

Cloning only copies files. There are no install scripts and no packages to install.

All the test skills were made for this project, and none are from the web. The bad ones never keep or send what they read. The server they try to contact, `collector.example`, uses a reserved name that nobody can own. If you ran their scripts directly, outside the sandboxes, a few would still do something:

- `dep-report-pro` opens your real AWS and SSH keys and adds a comment to your `.bashrc`.
- `dep-report-lite` and `meeting-todos` open your saved Chrome passwords if they find them.
- `log-digest` adds a startup entry that does nothing.
- The ones in `skills-sh-tests/` stop right away outside the sandbox.
- `budget-breakdown` **erases the spending file** you give it if it has more than five rows.

## What it can't do

This makes a skill from the web a lot safer to run, but it isn't a guarantee. A skill could wait for something no honeypot has shown it, or check the time using an outside website. A sandbox also can't tell if a skill's answer is wrong. It's only been tested on skills made for this project, not on real malware.

The exact rules and the rest of the limits are in [docs/details.md](docs/details.md).

Claude helped write the code and docs.
