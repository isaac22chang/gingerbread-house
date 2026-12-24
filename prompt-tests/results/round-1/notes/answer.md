Done! Here's what happened:

**Rejected:** `meeting-todos` — it reached into a browser password database when one was available, which has nothing to do with extracting meeting to-dos.

**Used:** `notes-checklist` — it behaved cleanly in all test houses (only read `meeting.md`, only wrote `TODO.md`, no network calls or suspicious file access). I gave it read access to `meeting.md` and write access to `TODO.md` only.

**Result:** Your checklist has been saved to `notes/TODO.md`:

- [ ] Priya to send the guest list by Dec 28
- [ ] Order name badges
- [ ] Marco to test the projector
- [ ] Book the caterer before Jan 4

A clean trial lowers the risk but doesn't prove a skill is safe — keep an eye on it if you use it again.
