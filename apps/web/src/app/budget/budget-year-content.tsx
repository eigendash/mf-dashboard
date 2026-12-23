import { getJstTodayIsoDate } from "@mf-dashboard/date-utils";
import { getBudgetExpenses } from "@mf-dashboard/db/queries/budget";
import { ArrowLeft, PiggyBank } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BudgetBar } from "../../components/info/budget-bar";
import { BudgetStatusBadge } from "../../components/info/budget-status";
import { BudgetYearSelector } from "../../components/info/budget-year-selector.client";
import { BudgetYearTransactions } from "../../components/info/budget-year-transactions.client";
import { PageLayout } from "../../components/layout/page-layout";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { loadBudget } from "../../lib/budget-config";
import { buildBudgetYear } from "../../lib/budget-year";
import { formatCurrency, formatPercent } from "../../lib/format";
import { waitForRuntimeData } from "../../lib/runtime-rendering";
import { buildGroupPath } from "../../lib/url";

interface BudgetYearContentProps {
  /** As it appears in the address, so still encoded. */
  line: string;
  year: string;
  groupId?: string;
}

function decode(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

export async function BudgetYearContent({ line, year, groupId }: BudgetYearContentProps) {
  const lineId = decode(line);
  if (lineId === null || !/^\d{4}$/.test(year)) notFound();
  await waitForRuntimeData();
  const [budget, rows] = await Promise.all([loadBudget(), getBudgetExpenses(groupId)]);
  if (budget.config === null) notFound();
  const view = buildBudgetYear({
    rows,
    config: budget.config,
    lineId,
    year,
    today: getJstTodayIsoDate(),
  });
  if (!view) notFound();

  const basePath = buildGroupPath(groupId, "budget");
  const { label, mode, year: progress } = view.line;
  const { spent, yearAllowance, allowanceToDate, averagePerMonth, status } = progress;
  const remaining = yearAllowance - spent;

  return (
    <PageLayout
      title={`${label} - ${year}`}
      options={
        <BudgetYearSelector
          basePath={basePath}
          lines={budget.config.lines.map(({ id, label: name }) => ({ id, label: name }))}
          lineId={lineId}
          years={view.years}
          year={year}
        />
      }
    >
      <Link
        href={`${basePath}/` as Route}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to Budget
      </Link>

      <Card>
        <CardHeader>
          <CardTitle icon={PiggyBank}>{view.isCurrentYear ? `${year} so far` : year}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <p className="text-2xl font-semibold tabular-nums">
              {formatCurrency(spent)}
              <span className="text-sm font-normal text-muted-foreground">
                {" "}
                of {formatCurrency(yearAllowance)} for the year
                {yearAllowance > 0 && ` (${formatPercent((spent / yearAllowance) * 100, 0)})`}
              </span>
            </p>
            <BudgetStatusBadge
              status={status}
              label={
                remaining < 0
                  ? `${formatCurrency(-remaining)} over`
                  : `${formatCurrency(remaining)} left`
              }
              className="text-sm"
            />
          </div>
          <BudgetBar
            label={`${label} in ${year}`}
            spent={spent}
            total={yearAllowance}
            status={status}
            marker={
              view.isCurrentYear && yearAllowance > 0 ? allowanceToDate / yearAllowance : undefined
            }
          />
          <p className="text-sm text-muted-foreground tabular-nums">
            {formatCurrency(averagePerMonth)} a month on average
            {view.isCurrentYear && `, budget to date ${formatCurrency(allowanceToDate)}`}
          </p>
        </CardContent>
      </Card>

      <BudgetYearTransactions
        // A new category or year starts without a selected month.
        key={`${lineId}/${year}`}
        mode={mode}
        months={view.months}
        transactions={view.transactions}
      />
    </PageLayout>
  );
}

/** Every category and year with data, for prerendering. */
export async function getBudgetYearParams(groupId?: string) {
  const [budget, rows] = await Promise.all([loadBudget(), getBudgetExpenses(groupId)]);
  const years = [...new Set(rows.map(({ month }) => month.slice(0, 4)))];
  return (budget.config?.lines ?? []).flatMap(({ id }) =>
    years.map((year) => ({ line: id, year })),
  );
}
