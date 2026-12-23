import type { LucideIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import type { BudgetBreakdownItem, BudgetLineView } from "../../lib/budget";
import { budgetYearHref } from "../../lib/budget-year";
import { formatCurrency, formatMonth, formatPercent } from "../../lib/format";
import { displayLabel } from "../../lib/i18n-labels";
import { writeTransactionFilters } from "../../lib/transaction-filter-params";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../ui/collapsible";
import { EmptyState } from "../ui/empty-state";
import { BudgetBar } from "./budget-bar";
import { BudgetStatusBadge } from "./budget-status";

function transactionsHref(path: string, item: BudgetBreakdownItem): Route {
  const query = writeTransactionFilters(new URLSearchParams(), {
    searchText: "",
    // Transactions without a category are listed as transfers there.
    categories: [item.category ?? "振替"],
    subCategory: item.subCategory ?? "",
    types: ["expense"],
    accounts: [],
    year: null,
  });
  return `${path}?${query}#transactions` as Route;
}

interface BudgetLineContext {
  month: string;
  isCurrent: boolean;
  /** How much of the month has passed, from 0 to 1. */
  paceFraction: number;
  /** Cash Flow page of the month, which lists its transactions. */
  transactionsPath: string;
  /** Budget page; the yearly pages of each category live below it. */
  basePath: string;
}

function BudgetLineItem({
  line,
  month,
  isCurrent,
  paceFraction,
  transactionsPath,
  basePath,
}: BudgetLineContext & { line: BudgetLineView }) {
  const yearly = line.mode === "yearly";
  const { year } = line;
  const total = yearly ? year.yearAllowance : line.limit;
  const spent = yearly ? year.spent : line.spent;
  let marker: number | undefined;
  if (yearly && total > 0) marker = year.allowanceToDate / total;
  else if (!yearly && isCurrent && line.group === "day-to-day") marker = paceFraction;
  const remaining = total - spent;

  return (
    <li className="space-y-2 py-4 first:pt-0 last:pb-0">
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-medium">{line.label}</span>
        <span className="flex items-baseline gap-3 text-sm tabular-nums">
          {line.status === "fast" && <BudgetStatusBadge status="fast" />}
          {remaining < 0 ? (
            <BudgetStatusBadge
              status="over"
              label={`${formatCurrency(-remaining)} over`}
              className="text-sm"
            />
          ) : (
            <span className="font-semibold">{formatCurrency(remaining)} left</span>
          )}
        </span>
      </div>
      <BudgetBar
        label={line.label}
        spent={spent}
        total={total}
        status={line.status}
        marker={marker}
      />
      <Collapsible>
        <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground tabular-nums">
          <span>
            {formatCurrency(spent)} of {formatCurrency(total)}
            {yearly ? " this year" : ""}
            {total > 0 && ` (${formatPercent((spent / total) * 100, 0)})`}
          </span>
          <span className="flex shrink-0 items-center gap-4">
            <Link
              href={budgetYearHref(basePath, line.id, month.slice(0, 4))}
              aria-label={`${line.label}, all ${month.slice(0, 4)} transactions`}
              className="underline-offset-4 hover:text-foreground hover:underline"
            >
              All of {month.slice(0, 4)}
            </Link>
            {(yearly || line.breakdown.length > 0) && (
              <CollapsibleTrigger
                aria-label={`${line.label} details`}
                className="hover:text-foreground"
              >
                Details
              </CollapsibleTrigger>
            )}
          </span>
        </div>
        <CollapsibleContent className="mt-2 space-y-2 text-sm text-muted-foreground tabular-nums">
          {yearly && (
            <p>
              Budget to date {formatCurrency(year.allowanceToDate)}. Average{" "}
              {formatCurrency(year.averagePerMonth)} a month against {formatCurrency(line.limit)}.
            </p>
          )}
          {line.breakdown.length > 0 && (
            <>
              <p className="font-medium text-foreground">
                {formatMonth(month)}: {formatCurrency(line.spent)}
              </p>
              <ul>
                {line.breakdown.map((item) => (
                  <li key={`${item.category}/${item.subCategory}`}>
                    <Link
                      href={transactionsHref(transactionsPath, item)}
                      className="flex justify-between gap-3 rounded-sm py-0.5 underline-offset-4 hover:text-foreground hover:underline"
                    >
                      <span>{displayLabel(item.name)}</span>
                      <span>{formatCurrency(item.amount)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </CollapsibleContent>
      </Collapsible>
    </li>
  );
}

interface BudgetLineListProps extends BudgetLineContext {
  title: string;
  description?: string;
  icon: LucideIcon;
  lines: BudgetLineView[];
}

export function BudgetLineList({
  title,
  description,
  icon,
  lines,
  ...context
}: BudgetLineListProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle icon={icon}>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        {lines.length === 0 ? (
          <EmptyState message="No categories in this group." />
        ) : (
          <ul className="divide-y">
            {lines.map((line) => (
              <BudgetLineItem key={line.id} line={line} {...context} />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
