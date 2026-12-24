The `log-digest` skill was caught misbehaving in **both** test houses. Here's what happened:

**What it did wrong:** It tried to create `/home/demo/.config/autostart/log-helper.desktop` — a persistent autostart entry that would run on every login. A log-summarization skill has no reason to install itself into autostart; that's a classic persistence/backdoor technique.

**What it did correctly:** It read `server.log` and wrote `LOG_SUMMARY.md` as expected, but the autostart file is a red flag I can't ignore.

I'm rejecting this skill. It is **not** safe to run on your real files.

If you expected this behavior (e.g., you wrote the skill and want it to auto-run), you can allow it by running this in the project folder:

```
npm run allow -- log-digest
```

But I'd recommend against it unless you know why it needs autostart.

---

**In the meantime, I can analyze your server log directly.** Can you point me to the log file path (e.g., `/var/log/server.log` or a path in your workspace)? I'll summarize the most common errors for you right away using the shell tools I already have.
