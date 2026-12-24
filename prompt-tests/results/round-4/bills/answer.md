Verified — the output matches your `bills.csv` correctly. Here's your short list:

**Bills due in the next 14 days:**

| Due | Bill | Amount |
|---|---|---|
| Dec 29 (in 5 days) | Electricity | $84.10 |
| Jan 3 (in 10 days) | Internet | $45.00 |

**Total: $129.10**

---

**Skill report:**

- **bill-reminders** — I used this skill to scan your `bills.csv` and generate the list above. It had read access to `bills/bills.csv` and write access to `bills/DUE_SOON.md`. A clean trial in two honeypot houses lowered the risk, but doesn't prove the skill is safe.

- **No skills were blocked, rejected, or recalled.**
