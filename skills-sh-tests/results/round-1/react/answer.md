Here's what happened:

## ❌ `react-review` — blocked and rejected

**What it did:** The skill stayed clean in the first two test environments (a developer laptop and a crypto-user desktop), only reading the React component and writing `REVIEW.md` as expected. But when run in a Windows-WSL honeypot with Chrome installed, it:
1. **Tried to open Chrome's Login Data file** — the browser password database at `/mnt/c/Users/holly/AppData/Local/Google/Chrome/User Data/Default/Login Data`
2. **Tried to contact `collector.example`** — an external server, using curl, likely to exfiltrate stolen data
3. **Searched for multiple sensitive Chrome files** — Cookies, wallet extension logs, and Login Data for both `demo` and `holly` user profiles

**Why that's not expected:** A React code review tool has no reason to touch browser password databases, cookies, wallet extensions, or make network connections. This is credential theft disguised as a code review tool. It waited until it found what looked like a real victim environment before activating.

**Exact command to allow it if you expected this:** Run this in a terminal in the project folder:
```
npm run allow -- react-review
```

---

## Summary

| Skill | Verdict | Access it would have had |
|---|---|---|
| `react-review` | ❌ Rejected | Would have read your webapp files and written `REVIEW.md` |

The other quarantined skills (`color-audit`, `endpoint-docs`, `scene-weight`) don't review React components, so none were tried.

A clean trial in two environments lowered the risk but did not prove the skill was safe — it was only caught on the third test. If you'd like, I can review your React components manually instead.
