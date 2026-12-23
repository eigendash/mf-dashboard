# Query recipes (SQLite)

Ready-to-run, read-only SQL for the Money Forward database. Every block is executed by
`scripts/check-llm-queries.mjs` against the demo database, so they match the real schema.
Read [CONTEXT.md](CONTEXT.md) first for the conventions (amounts are positive, `type` gives the direction,
category values are Japanese, transfers are not spending).

Date helpers: `date('now','localtime')` is today, `strftime('%Y-%m','now','localtime')` is the current month.
Always keep `LIMIT` small and select only the columns you need.

## Spending and income

### Latest expenses

```sql
SELECT t.date, t.category, t.sub_category, t.description, t.amount, a.name AS account
FROM transactions t JOIN accounts a ON a.id = t.account_id
WHERE t.type = 'expense' AND t.is_excluded_from_calculation = 0
ORDER BY t.date DESC, t.id DESC
LIMIT 30;
```

### Latest income

```sql
SELECT t.date, t.category, t.description, t.amount, a.name AS account
FROM transactions t JOIN accounts a ON a.id = t.account_id
WHERE t.type = 'income' AND t.is_excluded_from_calculation = 0
ORDER BY t.date DESC, t.id DESC
LIMIT 20;
```

### This month: income, expenses, net

```sql
SELECT
  SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END) AS income,
  SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS expense,
  SUM(CASE WHEN type = 'income' THEN amount WHEN type = 'expense' THEN -amount ELSE 0 END) AS net
FROM transactions
WHERE is_excluded_from_calculation = 0
  AND type IN ('income', 'expense')
  AND strftime('%Y-%m', date) = strftime('%Y-%m', 'now', 'localtime');
```

### Monthly trend, last 12 months

```sql
SELECT strftime('%Y-%m', date) AS month,
  SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END) AS income,
  SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS expense,
  SUM(CASE WHEN type = 'income' THEN amount WHEN type = 'expense' THEN -amount ELSE 0 END) AS net
FROM transactions
WHERE is_excluded_from_calculation = 0 AND type IN ('income', 'expense')
GROUP BY month
ORDER BY month DESC
LIMIT 12;
```

### Spending by category, this month

```sql
SELECT category, SUM(amount) AS total, COUNT(*) AS n,
       ROUND(100.0 * SUM(amount) / SUM(SUM(amount)) OVER (), 1) AS pct
FROM transactions
WHERE type = 'expense' AND is_excluded_from_calculation = 0
  AND strftime('%Y-%m', date) = strftime('%Y-%m', 'now', 'localtime')
GROUP BY category
ORDER BY total DESC;
```

### Sub-categories inside one category (replace the category value)

```sql
SELECT sub_category, SUM(amount) AS total, COUNT(*) AS n
FROM transactions
WHERE type = 'expense' AND is_excluded_from_calculation = 0
  AND category = '食費'
  AND date >= date('now', 'localtime', '-90 days')
GROUP BY sub_category
ORDER BY total DESC;
```

### This month vs last month, by category

```sql
WITH m AS (
  SELECT category,
    SUM(CASE WHEN strftime('%Y-%m', date) = strftime('%Y-%m', 'now', 'localtime') THEN amount ELSE 0 END) AS this_month,
    SUM(CASE WHEN strftime('%Y-%m', date) = strftime('%Y-%m', 'now', 'localtime', '-1 month') THEN amount ELSE 0 END) AS last_month
  FROM transactions
  WHERE type = 'expense' AND is_excluded_from_calculation = 0
    AND date >= date('now', 'localtime', 'start of month', '-1 month')
  GROUP BY category
)
SELECT category, this_month, last_month, this_month - last_month AS change
FROM m
ORDER BY ABS(this_month - last_month) DESC
LIMIT 15;
```

### Biggest expenses in the last 30 days

```sql
SELECT date, category, description, amount
FROM transactions
WHERE type = 'expense' AND is_excluded_from_calculation = 0
  AND date >= date('now', 'localtime', '-30 days')
ORDER BY amount DESC
LIMIT 15;
```

### Top merchants / descriptions, last 90 days

```sql
SELECT description, COUNT(*) AS n, SUM(amount) AS total
FROM transactions
WHERE type = 'expense' AND is_excluded_from_calculation = 0
  AND date >= date('now', 'localtime', '-90 days')
GROUP BY description
ORDER BY total DESC
LIMIT 20;
```

### Search by merchant text (replace KEYWORD; descriptions are mostly Japanese or romanised katakana)

```sql
SELECT date, description, category, amount
FROM transactions
WHERE type = 'expense' AND description LIKE '%KEYWORD%'
ORDER BY date DESC
LIMIT 30;
```

### Daily spending, last 30 days

```sql
SELECT date, SUM(amount) AS spent, COUNT(*) AS n
FROM transactions
WHERE type = 'expense' AND is_excluded_from_calculation = 0
  AND date >= date('now', 'localtime', '-30 days')
GROUP BY date
ORDER BY date DESC;
```

### Likely subscriptions: the same description in 3 or more different months

```sql
SELECT description, COUNT(DISTINCT strftime('%Y-%m', date)) AS months, ROUND(AVG(amount)) AS avg_amount, MAX(date) AS last_seen
FROM transactions
WHERE type = 'expense' AND is_excluded_from_calculation = 0
  AND date >= date('now', 'localtime', '-6 months')
GROUP BY description
HAVING months >= 3
ORDER BY avg_amount DESC
LIMIT 20;
```

## Balances and net worth

### Net worth now (latest snapshot of the all-accounts view)

```sql
WITH latest AS (SELECT id, date FROM daily_snapshots WHERE group_id = '0' ORDER BY date DESC LIMIT 1)
SELECT (SELECT date FROM latest) AS as_of,
  SUM(CASE WHEN h.type = 'asset'     THEN hv.amount ELSE 0 END) AS assets,
  SUM(CASE WHEN h.type = 'liability' THEN hv.amount ELSE 0 END) AS liabilities,
  SUM(CASE WHEN h.type = 'asset' THEN hv.amount ELSE -hv.amount END) AS net_worth
FROM holding_values hv JOIN holdings h ON h.id = hv.holding_id
WHERE hv.snapshot_id = (SELECT id FROM latest);
```

### Balance per account (latest snapshot)

```sql
WITH latest AS (SELECT id FROM daily_snapshots WHERE group_id = '0' ORDER BY date DESC LIMIT 1)
SELECT a.name AS account, h.type,
       SUM(hv.amount) AS balance
FROM holding_values hv
JOIN holdings h ON h.id = hv.holding_id
JOIN accounts a ON a.id = h.account_id
WHERE hv.snapshot_id = (SELECT id FROM latest)
GROUP BY a.id, h.type
ORDER BY h.type, balance DESC;
```

### Assets by category (latest snapshot)

```sql
WITH latest AS (SELECT id FROM daily_snapshots WHERE group_id = '0' ORDER BY date DESC LIMIT 1)
SELECT ac.name AS category, SUM(hv.amount) AS amount,
       ROUND(100.0 * SUM(hv.amount) / SUM(SUM(hv.amount)) OVER (), 1) AS pct
FROM holding_values hv
JOIN holdings h ON h.id = hv.holding_id
LEFT JOIN asset_categories ac ON ac.id = h.category_id
WHERE hv.snapshot_id = (SELECT id FROM latest) AND h.type = 'asset'
GROUP BY ac.name
ORDER BY amount DESC;
```

### Liabilities (latest snapshot)

```sql
WITH latest AS (SELECT id FROM daily_snapshots WHERE group_id = '0' ORDER BY date DESC LIMIT 1)
SELECT a.name AS account, h.name AS item, h.liability_category, hv.amount
FROM holding_values hv
JOIN holdings h ON h.id = hv.holding_id
JOIN accounts a ON a.id = h.account_id
WHERE hv.snapshot_id = (SELECT id FROM latest) AND h.type = 'liability'
ORDER BY hv.amount DESC;
```

### Investments with unrealized gain or loss (latest snapshot)

```sql
WITH latest AS (SELECT id FROM daily_snapshots WHERE group_id = '0' ORDER BY date DESC LIMIT 1)
SELECT h.name, a.name AS account, hv.amount AS value, hv.unrealized_gain, hv.unrealized_gain_pct, hv.daily_change
FROM holding_values hv
JOIN holdings h ON h.id = hv.holding_id
JOIN accounts a ON a.id = h.account_id
WHERE hv.snapshot_id = (SELECT id FROM latest) AND hv.unrealized_gain IS NOT NULL
ORDER BY hv.unrealized_gain DESC;
```

### Total assets trend: last value of each month, 24 months

```sql
SELECT substr(date, 1, 7) AS month, total_assets
FROM asset_history
WHERE group_id = '0'
  AND date IN (SELECT MAX(date) FROM asset_history WHERE group_id = '0' GROUP BY substr(date, 1, 7))
ORDER BY month DESC
LIMIT 24;
```

## Data quality

### Is the data fresh? Which accounts failed to sync?

```sql
SELECT a.name AS account, s.status, s.last_updated, s.error_message
FROM account_statuses s JOIN accounts a ON a.id = s.account_id
ORDER BY (s.status = 'ok'), s.last_updated;
```

### Latest dates in the database

```sql
SELECT
  (SELECT MAX(date) FROM transactions) AS latest_transaction,
  (SELECT MAX(date) FROM daily_snapshots WHERE group_id = '0') AS latest_snapshot,
  (SELECT COUNT(*) FROM transactions) AS transaction_rows;
```

### Spending targets (budget categories)

```sql
SELECT category_name, type FROM spending_targets WHERE group_id = '0' ORDER BY category_name;
```
