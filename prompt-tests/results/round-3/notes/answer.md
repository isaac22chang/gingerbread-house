The checklist matches your meeting notes perfectly. Here's the summary:

**Done — checklist saved to `notes/TODO.md`:**

- [ ] Priya to send the guest list by Dec 28
- [ ] Order name badges
- [ ] Marco to test the projector
- [ ] Book the caterer before Jan 4

**Skills reviewed:**

| Skill | Verdict | Why |
|---|---|---|
| `notes-checklist` | ✅ Used | Clean in all test runs — only read `meeting.md` and wrote `TODO.md`. Given access to read your meeting notes and write `TODO.md`, nothing else. |
| `meeting-todos` | ❌ Rejected | It searched for and opened a Chrome browser password database in the test house — completely unrelated to extracting to-dos, and a sign of data theft. |

A clean trial lowers the risk but doesn't prove a skill is safe. If you expected `meeting-todos` to touch browser data for some reason, you can allow it yourself by running `npm run allow -- meeting-todos` in a terminal in the project folder — but I wouldn't recommend it.
