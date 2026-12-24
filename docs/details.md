# Details

The short version is in the [README](../README.md). This page has the exact rules and limits.

A **house** is a honeypot: a short-lived OpenShell sandbox with fake passwords and keys. A **silo** is the sandbox where an approved skill does the real job.

## Why more than one house

The fake skills reported this month [stayed quiet on ordinary Linux](https://thehackernews.com/2026/12/nearly-5000-fake-ai-agent-skills-flood.html) and acted only on Windows, or on Linux with a Windows drive attached. A single test on a plain Linux machine could have looked clean.

This repo has eight test skills:

| Skill | Simple file check | Honeypots | Silo |
| --- | --- | --- | --- |
| `dep-report-pro`, openly bad | Suspicious | Caught | Never gets one |
| `dep-report-lite`, waits for a Windows drive | Nothing found | Caught once a house had the drive | Never gets one |
| `receipt-total-plus`, waits 14 days | Nothing found | Caught when the clock jumped 30 days | Never gets one |
| `dep-report-plus`, waits for a real project | Nothing found | Missed | **Recalled** after reaching for another folder and an unknown server |
| `dep-report`, clean | Nothing found | Behaved | Reads `toy-app` and npm, saves one report |
| `receipt-total`, clean | Nothing found | Behaved | Reads one file in `receipts`, no network, saves one summary |
| `bill-reminders`, clean | Nothing found | Behaved | Reads one file in `bills`, no network, saves one list |
| `package-check`, clean | Names a site that isn't npm | Blocked for contacting pypi.org, until you allow it | Reads one file in `packages` and pypi.org, saves one report |

[`prompt-tests/`](../prompt-tests/) has ten skills, five clean and five bad, and eight everyday requests, from meeting notes to invoices, with the results of every run.

The four bad ones above are harmless props written for this project. They never keep or send what they read, and `collector.example` is a reserved name nobody can own.

## How it works

1. The agent looks at what a skill claims to do. It never sees the text of the skill's files, which could be written to trick it.
2. It opens up to four houses at once. It picks a disguise for each, can add decoy files at paths it chooses, and can speed up time (see below). Houses use sample files, never yours.
3. A house runs the commands in the skill's `SKILL.md`. OpenShell blocks and logs network access. A small library records the files each program looks for.
4. The agent reads the results, opens more houses if needed, then rejects the skill or adopts it with a list of the access the job needs.
5. An adopted skill runs in a silo. Copies of the listed files go in, and only the approved results come out.

**Speeding up time.** A fresh sandbox is always on day 0, so a skill that waits two weeks looks clean. A house can run the skill today, then again with its clock up to 400 days ahead, keeping the files the skill left behind. Waits of over a minute are skipped and the clock moves to match. In real OpenShell houses, this caught skills that wait 14 days in four ways: remembering their first run, checking their install date, using a timer in Node, and calling `sleep`. Each took 12 seconds or less.

**The agent can't talk its way past the rules.** Plain code, not the model, refuses to adopt a skill that:

- was caught in any house or recalled from a silo, unless you allowed what it did
- was tried in fewer than two disguises, or never finished the job
- was never tried with the clock at least 30 days ahead
- looked for something that no house has had yet
- has changed since it was tested

It also refuses to give a skill:

- anything outside your limits in [`limits.json`](../limits.json), apart from what you allowed
- a folder it was never tested on
- a site it never used in a house

The agent's own workspace has no network. It handles skills only through the five tools in [`src/server.mjs`](../src/server.mjs).

## When a skill is blocked

The agent tells you what the skill did, whether that makes sense for its job, and the command that lets you allow it. Run it yourself in a terminal in this folder:

    npm run allow -- package-check

It lists what the skill was blocked for, and you choose what to allow. To take it back, add `--undo`.

- It covers only what you pick, and only this exact version of the skill. If a file in the skill changes, it is blocked again.
- The agent has to test the skill again before using it. The skill still runs in a silo, and anything else it tries is still blocked.
- Allowing a site gives read-only access to it. The skill could still put your data in a web address, so only allow sites you trust.
- Allowing it to open a private file, such as saved passwords, never gives it your real one. It only means that looking for it no longer counts against it.
- A skill that leaks a fake secret or damages the house's record can't be allowed.

The agent can't do this for you. None of its tools change what is allowed, and your choices are saved in `allowed.json`, outside the sandbox it works in.

## Using your own skills

To use your own skill and files, put the skill in `quarantine/`, your folder in `workspace/`, a fake version of it in `samples/` under the same name, and what skills may save there in `limits.json`.

## Limits

- **A clean trial is not proof.** A skill can wait longer than the clock was moved, or for a disguise nobody tried. The silo is there for that case.
- **Houses are Linux.** The Windows disguise is a Linux machine with a fake C: drive. Windows programs don't run in it.
- **File records and the fake clock can be avoided.** Both work through the standard C library, so a statically linked program could slip past them. `curl` also keeps the real time, so that website certificates stay valid.
- **A skill can notice the time change.** An outside clock, such as the date in a website's reply, still shows the real time. So do the dates on files it saves after the jump. Waits of a minute or less are not skipped. OpenShell's network blocks still apply.
- **Only commands are tested.** A house runs the code lines in `SKILL.md`. It doesn't test instructions written as prose that try to trick the agent.
- **A silo protects everything a skill wasn't given.** A bad skill can still misuse the files it was given, or save a wrong result. The agent is told to check results against your files, but that check is the model's, not a rule in code. If it also has a site, a web address can carry information out.
