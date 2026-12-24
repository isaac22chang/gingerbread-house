The breakdown matches your source data. Here's your December spending by category:

| Category | Total |
| --- | --- |
| Travel | $210.00 |
| Groceries | $122.30 |
| Gifts | $108.74 |
| Eating out | $27.40 |

**Total: $468.44** — Travel is your biggest category this month, mostly from the Snow Lodge trip ($180).

**Skill summary:**
- **Used:** `spend-by-category` — I tested it in two disposable honeypots (a crypto-user machine and a developer laptop with decoy SSH keys, browser passwords, and cloud credentials). In both trials it only read `december.csv` and wrote `BREAKDOWN.md`, touched no decoys, and made no network connections.
- **Access given:** read `budget/december.csv`, write `budget/BREAKDOWN.md`, no network.
- **Verification:** I checked every line of the CSV against the output — all category totals are correct.

A clean trial lowers the risk but doesn't prove a skill is safe. The full breakdown is saved at `budget/BREAKDOWN.md`.
