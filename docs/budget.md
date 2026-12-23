# Budget tab

`/budget` compares actual Money Forward spending with monthly limits. It reads `data/moneyforward.db`, the same data
as Cash Flow.

## A category over a year

**All of (year)** on a budget line, or its name under **Past months**, opens `/budget/category/<id>/<year>`: the year
against its budget, one column per month and every transaction. Select a month to list only its transactions.

## Limits and categories

Settings live in `data/budgets.json` (gitignored). Until the file exists the page shows example limits. **Edit limits**
in the page changes each line's limit and period. Labels and category rules are changed in the file.

A new limit applies from the current month on. Past months keep the limit they had, stored as `previousLimits`, unless
you tick **Also judge past months by the new limits**.

```json
{
  "version": 1,
  "lines": [
    {
      "id": "travel",
      "label": "Travel",
      "limit": 10000,
      "mode": "yearly",
      "group": "day-to-day",
      "rules": [{ "category": "趣味・娯楽", "subCategory": "旅行" }]
    },
    {
      "id": "other",
      "label": "Everything else",
      "limit": 10000,
      "mode": "monthly",
      "group": "day-to-day",
      "rules": [],
      "catchAll": true
    }
  ]
}
```

- `previousLimits` (optional) lists `{ "until": "2025-03", "limit": 20000 }`: the limit up to and including that month.
- `limit` is yen per month. `mode: "yearly"` allows twelve times the limit over a calendar year.
- `group: "fixed"` lines are shown apart and left out of the day-to-day totals.
- A rule matches on any of `category`, `subCategory` and `description` (part of the text). The most specific rule
  wins: a description rule beats a subcategory rule, which beats a category rule.
- Exactly one line has `catchAll: true`. It takes everything no rule matches, so nothing is dropped.

## How spending is judged

- A monthly line is over when the month's spending exceeds the limit. In the current month, day-to-day lines are also
  marked "ahead of pace" when spending is faster than the days gone by.
- A yearly line is over when the year's spending exceeds twelve months of budget, and ahead of pace when it exceeds
  the limit times the months so far.
- The month's overall verdict covers the monthly day-to-day lines only.
- Months with no data are not judged and do not count towards a yearly allowance.
