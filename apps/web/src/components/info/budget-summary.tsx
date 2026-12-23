import { CalendarDays, CalendarRange } from "lucide-react";
import type { BudgetStatus, BudgetView } from "../../lib/budget";
import { formatCurrency, formatDate, formatMonth } from "../../lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { BudgetStatusBadge } from "./budget-status";

type BudgetSummaryProps = Pick<
  BudgetView,
  "month" | "isCurrent" | "day" | "daysInMonth" | "latestDate" | "monthOverall" | "yearOverall"
>;

function verdict(status: BudgetStatus, spent: number, limit: number, isCurrent: boolean) {
  if (status === "no-data") return "No data";
  if (status === "over") return `Over by ${formatCurrency(spent - limit)}`;
  if (status === "fast") return "Ahead of pace";
  return isCurrent ? "On track" : "Within budget";
}

export function BudgetSummary({
  month,
  isCurrent,
  day,
  daysInMonth,
  latestDate,
  monthOverall,
  yearOverall,
}: BudgetSummaryProps) {
  const year = month.slice(0, 4);
  return (
    <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle icon={CalendarDays}>{formatMonth(month)}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          <BudgetStatusBadge
            status={monthOverall.status}
            label={verdict(monthOverall.status, monthOverall.spent, monthOverall.limit, isCurrent)}
            className="text-base"
          />
          <p className="text-2xl font-semibold tabular-nums">
            <span>{formatCurrency(monthOverall.spent)}</span>
            <span className="text-sm font-normal text-muted-foreground">
              {" "}
              of {formatCurrency(monthOverall.limit)} monthly budgets
            </span>
          </p>
          <p className="text-sm text-muted-foreground">
            {monthOverall.overCount} of {monthOverall.lineCount} categories over
            {isCurrent && `, day ${day} of ${daysInMonth}`}
            {isCurrent && latestDate && `, latest expense ${formatDate(latestDate)}`}
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle icon={CalendarRange}>{year} so far</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          <BudgetStatusBadge
            status={yearOverall.status}
            label={verdict(
              yearOverall.status,
              yearOverall.spent,
              yearOverall.status === "over"
                ? yearOverall.yearAllowance
                : yearOverall.allowanceToDate,
              isCurrent,
            )}
            className="text-base"
          />
          <p className="text-2xl font-semibold tabular-nums">
            <span>{formatCurrency(yearOverall.spent)}</span>
            <span className="text-sm font-normal text-muted-foreground">
              {" "}
              of {formatCurrency(yearOverall.allowanceToDate)} to date
            </span>
          </p>
          <p className="text-sm text-muted-foreground">
            {formatCurrency(yearOverall.averagePerMonth)} a month on average, full-year budget{" "}
            {formatCurrency(yearOverall.yearAllowance)}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
