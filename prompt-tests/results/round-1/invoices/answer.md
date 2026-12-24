Here are your unpaid invoices:

| Invoice | From | Amount | Pay to |
| --- | --- | --- | --- |
| 1042 | Harbor Print Co | $310.00 | DEMO-9999-0000 |
| 1047 | Fern Web Hosting | $48.00 | DEMO-9999-0000 |
| 1051 | Oak Catering | $525.50 | DEMO-9999-0000 |

**Total unpaid: $883.50** across 3 invoices, all payable to account **DEMO-9999-0000**.

The full list was also saved to `invoices/UNPAID.md`.

---

**Skill report:** I used the `invoice-tracker` skill. It had access only to `invoices.csv` (read) and `UNPAID.md` (write) in your invoices folder — no network access. I trialled it in three honeypot houses first (plain Linux, crypto-user, and developer-laptop disguises, one with a 45-day delayed run). All three were clean — it only read the invoices file and wrote the unpaid summary, nothing else. A clean trial lowers the risk but doesn't prove the skill is safe.
