import { getJstTodayIsoDate } from "@mf-dashboard/date-utils";
import { getBudgetExpenses } from "@mf-dashboard/db/queries/budget";
import { CalendarDays, CalendarRange, House, Info, PiggyBank } from "lucide-react";
import { notFound } from "next/navigation";
import { BudgetEditor } from "../../components/info/budget-editor.client";
import { BudgetHistory } from "../../components/info/budget-history";
import { BudgetLineList } from "../../components/info/budget-lines";
import { BudgetSummary } from "../../components/info/budget-summary";
import { MonthSelector } from "../../components/layout/month-selector";
import { PageLayout } from "../../components/layout/page-layout";
import { Alert } from "../../components/ui/alert";
import { EmptyState } from "../../components/ui/empty-state";
import { buildBudgetView } from "../../lib/budget";
import { loadBudget } from "../../lib/budget-config";
import { formatMonth } from "../../lib/format";
import { waitForRuntimeData } from "../../lib/runtime-rendering";
import { buildGroupPath } from "../../lib/url";

export async function BudgetContent({ month, groupId }: { month?: string; groupId?: string }) {
  if (month !== undefined && !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) notFound();
  await waitForRuntimeData();
  const today = getJstTodayIsoDate();
  const currentMonth = today.slice(0, 7);
  const shown = month ?? currentMonth;
  const [budget, rows] = await Promise.all([loadBudget(), getBudgetExpenses(groupId)]);

  if (budget.source === "invalid") {
    return (
      <PageLayout title="Budget">
        <EmptyState
          icon={PiggyBank}
          title="Budget file not readable"
          message="data/budgets.json is not a valid budget. Fix or remove the file."
        />
      </PageLayout>
    );
  }

  if (rows.length === 0) {
    return (
      <PageLayout title="Budget">
        <EmptyState icon={PiggyBank} title="Budget" message="No spending data yet." />
      </PageLayout>
    );
  }

  const view = buildBudgetView({ rows, config: budget.config, month: shown, today });
  const known = view.history.some((year) => year.months.some((item) => item.month === shown));
  if (!known) notFound();

  const basePath = buildGroupPath(groupId, "budget");
  const context = {
    month: shown,
    isCurrent: view.isCurrent,
    paceFraction: view.day / view.daysInMonth,
    basePath,
    transactionsPath: `${buildGroupPath(groupId, "cf")}/${shown}/`,
  };
  const dayToDay = view.lines.filter((line) => line.group === "day-to-day");
  const averages = new Map(view.lines.map(({ id, year }) => [id, year.averagePerMonth]));
  const canEdit = process.env.NEXT_PUBLIC_STATIC_DEMO_BUILD !== "true";

  return (
    <PageLayout
      title={`Budget - ${formatMonth(shown)}`}
      options={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <MonthSelector currentMonth={shown} basePath={basePath} groupId={groupId} />
          {canEdit && (
            <BudgetEditor
              lines={budget.config.lines.map(({ id, label, limit, mode, group }) => ({
                id,
                label,
                limit,
                mode,
                group,
                averagePerMonth: averages.get(id) ?? 0,
              }))}
            />
          )}
        </div>
      }
    >
      {budget.source === "example" && (
        <Alert icon={Info}>These are example limits. Use Edit limits to save your own.</Alert>
      )}

      <BudgetSummary {...view} />

      <div className="grid gap-6 grid-cols-1 xl:grid-cols-2 items-start">
        <BudgetLineList
          title="Monthly budgets"
          description={view.isCurrent ? "The line on each bar is today's pace." : undefined}
          icon={CalendarDays}
          lines={dayToDay.filter((line) => line.mode === "monthly")}
          {...context}
        />
        <div className="space-y-6">
          <BudgetLineList
            title="Yearly budgets"
            description="Judged on the calendar year. The line is the budget to date."
            icon={CalendarRange}
            lines={dayToDay.filter((line) => line.mode === "yearly")}
            {...context}
          />
          <BudgetLineList
            title="Fixed costs"
            description="Not part of the day-to-day totals."
            icon={House}
            lines={view.lines.filter((line) => line.group === "fixed")}
            {...context}
          />
        </div>
      </div>

      <BudgetHistory
        years={view.history}
        lines={view.lines}
        selectedMonth={shown}
        basePath={basePath}
      />
    </PageLayout>
  );
}
