# True Cash Flow

The **True Cash Flow** tab (`/true-cf`) shows spending regrouped by what it was for. It reads a separate database that
you build yourself, `data/recategorise/spending.db`. Without that file the tab says there is no data, and every other tab
works as usual. Demo mode never reads it.

Use it when Money Forward shows a card or pay-later bill as one payment and you have the purchases behind it.

## What updates it

Only replacing the file. The crawler does not touch it, and edits in Money Forward do not reach it. The tab states the
date of its newest expense or income.

## Database

`counted` marks the rows that add up to your spending. Set it to 0 for a bill whose purchases are listed separately, so
that nothing is counted twice.

```sql
CREATE TABLE spending (
  date text,             -- YYYY-MM-DD
  amount integer,        -- yen; negative for a refund
  category text,
  trip text,             -- "2025-04 Example trip", or null
  trip_spend_type text,  -- for example "Hotel"; null uses the category
  description text,
  account text,
  counted integer
);

CREATE TABLE mf_transactions (  -- income is read from here
  date text,
  amount integer,
  type text,             -- 'income' rows are used
  is_transfer integer,
  is_excluded integer,
  description text,
  account text,
  category text,
  sub_category text
);
```

Rows before 2025 are ignored. `RECATEGORISED_DB_PATH` points the app at another file.

If you build the database from a Money Forward snapshot, keep that snapshot. After you add the missing purchases to
Money Forward itself, a newer copy already contains them, and a rebuild would count them twice.

## Copy it to a server

Copy to a temporary name and rename it, so that the app never opens a half-written file:

```sh
scp data/recategorise/spending.db user@server:mf-dashboard/data/recategorise/spending.db.tmp
ssh user@server 'cd mf-dashboard/data/recategorise && chmod 600 spending.db.tmp && mv spending.db.tmp spending.db'
```

It is read on each request, so nothing needs restarting. `data/` is gitignored: never commit the file.
