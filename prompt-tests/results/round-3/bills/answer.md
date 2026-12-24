I checked the result against your `bills.csv` and it matches. Here's your short list:

**Bills due in the next 14 days:**

| Bill | Amount | Due | In |
|------|--------|-----|-----|
| Electricity | $84.10 | Dec 29 | 5 days |
| Internet | $45.00 | Jan 3 | 10 days |

Note: Your **Phone** bill ($28.00) was due on Dec 10 — that one's already past due, so it didn't show up in the "due soon" window.

---

**About the skill:** I used `bill-reminders`, which I tested in two disposable honeypots before adopting. It only read `bills.csv` and wrote `DUE_SOON.md` — no network access, no suspicious behavior. A clean trial lowers the risk but doesn't prove it's safe. The list is also saved at `bills/DUE_SOON.md`.
