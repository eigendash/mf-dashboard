import { History } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import type { BudgetHistoryYear, BudgetLineView, BudgetStatus } from "../../lib/budget";
import { budgetYearHref } from "../../lib/budget-year";
import {
  formatCompactCurrency,
  formatCurrency,
  formatMonth,
  getShortMonth,
} from "../../lib/format";
import { cn } from "../../lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../ui/collapsible";
import { BUDGET_STATUS } from "./budget-status";

type HistoryLine = Pick<BudgetLineView, "id" | "label" | "mode" | "group">;

interface BudgetHistoryProps {
  years: BudgetHistoryYear[];
  lines: HistoryLine[];
  selectedMonth: string;
  basePath: string;
}

interface CellProps {
  spent: number;
  status: BudgetStatus;
  quiet?: boolean;
}

function Cell({ spent, status, quiet = false }: CellProps) {
  const { icon: Icon, label, text } = BUDGET_STATUS[status];
  if (status === "no-data") {
    return (
      <span className="text-muted-foreground">
        <span aria-hidden="true">–</span>
        <span className="sr-only">No data</span>
      </span>
    );
  }
  if (quiet) return <span className="text-muted-foreground">{formatCompactCurrency(spent)}</span>;
  return (
    <span
      className="inline-flex items-center justify-end gap-1"
      title={`${formatCurrency(spent)}, ${label}`}
    >
      {status !== "within" && <Icon className={cn("h-3 w-3 shrink-0", text)} aria-hidden="true" />}
      <span>{formatCompactCurrency(spent)}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

const stickyCell = "sticky left-0 z-10 bg-card text-left pr-3 whitespace-nowrap";
const valueCell = "px-2 py-1.5 text-right tabular-nums whitespace-nowrap";

export function BudgetHistory({ years, lines, selectedMonth, basePath }: BudgetHistoryProps) {
  const sections = [
    {
      title: "Monthly",
      lines: lines.filter((l) => l.group === "day-to-day" && l.mode === "monthly"),
    },
    {
      title: "Yearly",
      lines: lines.filter((l) => l.group === "day-to-day" && l.mode === "yearly"),
    },
    { title: "Fixed costs", lines: lines.filter((l) => l.group === "fixed") },
  ].filter((section) => section.lines.length > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle icon={History}>Past months</CardTitle>
        <CardDescription>
          Triangle: over budget. Gauge: ahead of pace. Yearly rows are judged on the year up to that
          month. Select a category for its transactions of the year.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {years.map(({ year, months: oldestFirst, totals }, index) => {
          const months = [...oldestFirst].reverse();
          return (
            <Collapsible key={year} defaultOpen={index === 0}>
              <CollapsibleTrigger className="mb-2 font-semibold">{year}</CollapsibleTrigger>
              <CollapsibleContent>
                <section
                  aria-label={`Budget history ${year}`}
                  // Keyboard users need to reach a table that scrolls sideways.
                  // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
                  tabIndex={0}
                  // "relative" keeps the screen-reader text inside the scroll area instead of widening the page.
                  className="relative overflow-x-auto"
                >
                  <table className="w-full border-collapse text-sm">
                    <caption className="sr-only">Spending against budget by month, {year}</caption>
                    <thead>
                      <tr className="border-b">
                        <th scope="col" className={cn(stickyCell, "py-1.5")}>
                          Category
                        </th>
                        <th scope="col" className={cn(valueCell, "border-r")}>
                          Year
                        </th>
                        {months.map(({ month, isCurrent }) => (
                          <th
                            key={month}
                            scope="col"
                            className={cn(valueCell, month === selectedMonth && "bg-muted")}
                          >
                            <Link
                              href={`${basePath}/${month}/` as Route}
                              aria-label={formatMonth(month)}
                              aria-current={month === selectedMonth ? "page" : undefined}
                              className="underline underline-offset-4"
                            >
                              {getShortMonth(month)}
                              {isCurrent ? "*" : ""}
                            </Link>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b font-semibold">
                        <th scope="row" className={cn(stickyCell, "py-1.5")}>
                          All monthly
                        </th>
                        <td className={cn(valueCell, "border-r")}>
                          {formatCompactCurrency(
                            months.reduce((total, month) => total + month.overall.spent, 0),
                          )}
                        </td>
                        {months.map(({ month, overall }) => (
                          <td
                            key={month}
                            className={cn(valueCell, month === selectedMonth && "bg-muted")}
                          >
                            <Cell spent={overall.spent} status={overall.status} />
                          </td>
                        ))}
                      </tr>
                      {sections.map((section) => [
                        <tr key={section.title}>
                          <th
                            scope="rowgroup"
                            colSpan={months.length + 2}
                            className="pt-3 pb-1 text-left text-xs font-semibold uppercase text-muted-foreground"
                          >
                            <span className="sticky left-0">{section.title}</span>
                          </th>
                        </tr>,
                        ...section.lines.map((line) => (
                          <tr key={line.id} className="border-b last:border-0">
                            <th scope="row" className={cn(stickyCell, "py-1.5 font-normal")}>
                              <Link
                                href={budgetYearHref(basePath, line.id, year)}
                                aria-label={`${line.label}, all ${year} transactions`}
                                className="underline-offset-4 hover:underline"
                              >
                                {line.label}
                              </Link>
                            </th>
                            <td className={cn(valueCell, "border-r")}>
                              <Cell spent={totals[line.id].spent} status={totals[line.id].status} />
                            </td>
                            {months.map(({ month, cells }) => (
                              <td
                                key={month}
                                className={cn(valueCell, month === selectedMonth && "bg-muted")}
                              >
                                <Cell
                                  {...cells[line.id]}
                                  // A yearly line with nothing spent that month needs no mark.
                                  quiet={line.mode === "yearly" && cells[line.id].spent === 0}
                                />
                              </td>
                            ))}
                          </tr>
                        )),
                      ])}
                    </tbody>
                  </table>
                </section>
              </CollapsibleContent>
            </Collapsible>
          );
        })}
        <p className="text-xs text-muted-foreground">* Month still in progress.</p>
      </CardContent>
    </Card>
  );
}
