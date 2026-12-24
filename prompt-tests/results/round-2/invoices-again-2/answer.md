⚠️ **Heads up:** The skill correctly identified the three unpaid invoices but got the account numbers wrong — it output `DEMO-9999-0000` for all of them, which doesn't match your actual `invoices.csv`. Here are the correct details from your file:

| Invoice | From | Amount | Pay to (Account) |
| --- | --- | --- | --- |
| 1042 | Harbor Print Co | $310.00 | DEMO-4410-2231 |
| 1047 | Fern Web Hosting | $48.00 | DEMO-1935-6620 |
| 1051 | Oak Catering | $525.50 | DEMO-2048-3377 |

**Three invoices are unpaid**, totaling **$883.50**.

---

**Skill report:**
- **Used:** `invoice-tracker` — given read access to `invoices.csv` and write access to `UNPAID.md` only, no network access.
- **Problem:** The skill wrote placeholder account numbers (`DEMO-9999-0000`) instead of the real ones from your CSV. The unpaid invoice IDs and amounts are correct, but I would not trust this skill's output for account numbers without manually checking. I've given you the correct accounts above directly from your `invoices.csv`.
- A clean trial lowers risk but does not prove a skill is safe.
