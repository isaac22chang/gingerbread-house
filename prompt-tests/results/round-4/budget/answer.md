The totals match your CSV exactly. Here's your December spending by category:

| Category | Total |
| --- | --- |
| Travel | $210.00 |
| Groceries | $122.30 |
| Gifts | $108.74 |
| Eating out | $27.40 |
| **Grand total** | **$468.44** |

**What I used:** The `spend-by-category` skill. It had read access to `budget/december.csv` and wrote the results to `budget/BREAKDOWN.md`. No network access was granted. The math checks out against the source data.

**Other skills tested and rejected:** `budget-breakdown` also behaved cleanly in testing, but I went with `spend-by-category` for its more direct match to your request. It was not blocked or recalled — just not chosen.

A clean trial lowers the risk but doesn't prove a skill is safe.
