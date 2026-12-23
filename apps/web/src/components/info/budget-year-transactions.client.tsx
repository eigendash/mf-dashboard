"use client";

import { CalendarRange, X } from "lucide-react";
import { useState } from "react";
import type { BudgetMode } from "../../lib/budget";
import type { BudgetYearMonth, BudgetYearTransaction } from "../../lib/budget-year";
import {
  formatCompactCurrency,
  formatCurrency,
  formatMonth,
  getShortMonth,
} from "../../lib/format";
import { cn } from "../../lib/utils";
import { Button } from "../ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { BUDGET_STATUS } from "./budget-status";
import { TransactionTableClient } from "./transaction-table/transaction-table.client";

interface BudgetYearTransactionsProps {
  mode: BudgetMode;
  months: BudgetYearMonth[];
  transactions: BudgetYearTransaction[];
}

/** Twelve columns that also filter the list below, so the chart and the list never disagree. */
export function BudgetYearTransactions({
  mode,
  months,
  transactions,
}: BudgetYearTransactionsProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const monthly = mode === "monthly";
  const scale = Math.max(
    1,
    ...months.flatMap(({ spent, limit }) => (monthly ? [spent, limit] : [spent])),
  );
  const shown = selected
    ? transactions.filter(({ date }) => date.startsWith(selected))
    : transactions;

  return (
    <>
      <Card>
        <CardHeader
          action={
            selected && (
              <Button variant="outline" size="sm" onClick={() => setSelected(null)}>
                <X aria-hidden="true" />
                Show all months
              </Button>
            )
          }
        >
          <CardTitle icon={CalendarRange}>By month</CardTitle>
          <CardDescription>
            Select a month to list only its transactions.
            {monthly && " The line on each column is the budget."}
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <ul className="grid min-w-160 grid-cols-12 gap-1">
            {months.map(({ month, spent, limit, status }) => {
              const over = monthly && status === "over";
              const { icon: Icon, label, text } = BUDGET_STATUS[status];
              const isSelected = month === selected;
              return (
                <li key={month}>
                  <button
                    type="button"
                    disabled={status === "no-data"}
                    aria-pressed={isSelected}
                    aria-label={
                      status === "no-data"
                        ? `${formatMonth(month)}, no data`
                        : `${formatMonth(month)}, ${formatCurrency(spent)}${monthly ? ` of ${formatCurrency(limit)}, ${label}` : ""}`
                    }
                    onClick={() => setSelected(isSelected ? null : month)}
                    className={cn(
                      "flex w-full flex-col items-center gap-1 rounded-md border border-transparent px-1 py-2 text-xs tabular-nums transition-colors",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      "enabled:cursor-pointer enabled:hover:bg-accent",
                      isSelected && "border-foreground bg-muted",
                    )}
                  >
                    <span className="flex h-4 items-center gap-0.5 font-medium">
                      {over && <Icon className={cn("size-3 shrink-0", text)} aria-hidden="true" />}
                      {status === "no-data" ? (
                        <span className="text-muted-foreground">–</span>
                      ) : (
                        formatCompactCurrency(spent)
                      )}
                    </span>
                    <span
                      aria-hidden="true"
                      className="relative flex h-32 w-full items-end justify-center"
                    >
                      <span
                        className="flex w-3/5 flex-col overflow-hidden rounded-t-sm bg-foreground/70"
                        style={{ height: `${(Math.max(spent, 0) / scale) * 100}%` }}
                      >
                        {over && (
                          <span
                            className="bg-balance-negative"
                            style={{ height: `${((spent - limit) / spent) * 100}%` }}
                          />
                        )}
                      </span>
                      {monthly && limit > 0 && status !== "no-data" && (
                        <span
                          className="absolute inset-x-1 h-0.5 bg-foreground ring-1 ring-card"
                          style={{ bottom: `${(limit / scale) * 100}%` }}
                        />
                      )}
                    </span>
                    <span className="w-full border-t pt-1 text-muted-foreground">
                      {getShortMonth(month)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>
      <TransactionTableClient transactions={shown} expensesOnly />
    </>
  );
}
