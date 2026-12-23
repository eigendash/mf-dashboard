# Savings tab

`/savings` shows what a month leaves after bills and card payments, and splits it between goals. It plans and tracks
only. It never moves money.

## What a month leaves

`Income - Going out = Left to assign`, counted at the bank accounts:

- Card purchases count when the card is paid, not when you buy. Payments for cards that are not linked count too.
- Moves between your own bank accounts, and to or from a broker, are left out.
- Real entries replace expected ones as they arrive. An expected payment whose usual day has passed stays expected
  until the month ends.
- Income is predicted for this month and the next two. Later months show only card payments with a set amount.

## Cash balance

The top of the page shows all bank accounts together now, what is owed on cards, and for this month and the next two
the expected balance at month end. NISA amounts not yet contributed and planned spending from goals
are taken off. Cash goals are not, because that money is still in the bank.

## Income and bills

**Income & bills** holds what to expect:

- **Amount.** Fixed, a number of hours or units times a rate, or the working days of the month before times hours and a
  rate. Working days leave out Japanese public holidays. A single month can have its own amount.
- **Text in the bank entry.** Part of the description or category in Money Forward, with commas between alternatives.
  An entry with this text replaces the expected amount, whatever its size. Without it, an entry within 25% of the
  amount counts.
- **Allowance for everything else.** Shrinks as entries arrive that no other bill accounts for.
- **Bank balance.** The balance you want to show until a date, and a floor that always applies. The page warns when the
  projected balance of all bank accounts goes below either.

Recurring payments found in past months are added unless one of your bills covers them. Recurring income is added only
while you have not listed any yourself, so an old salary is not predicted.

## Goals

- **Something to pay for** and **Cash savings** can have a target and a date. The page spreads what is missing over the
  months before the date. Spending recorded on a purpose still counts as progress; taking money out of cash savings
  does not.
- **NISA Tsumitate** and **NISA Growth** count per calendar year, up to ¥1,200,000 and ¥2,400,000. Money Forward does
  not say which one a fund is in, so tick **Contributed** once you have paid in.
- An amount is planned until the month's income has arrived, then it counts as saved.
- **Fill suggested** gives each goal what it needs, from the top, until the money runs out.

## Where it is stored

`data/savings.json` (gitignored), next to the database, so rebuilding the database does not touch it. Everything can be
edited in the page. `revision` goes up with every save, and a save from an outdated page is refused. `SAVINGS_PATH`
points the app at a different file.
