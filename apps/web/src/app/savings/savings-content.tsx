import { getJstTodayIsoDate, shiftYearMonthKey } from "@mf-dashboard/date-utils";
import { getAvailableMonths } from "@mf-dashboard/db";
import { PiggyBank } from "lucide-react";
import { notFound } from "next/navigation";
import { SavingsBalance } from "../../components/info/savings-balance";
import { SavingsCardPayments } from "../../components/info/savings-card-payments";
import { getSavingsData } from "../../components/info/savings-data";
import { SavingsGoals } from "../../components/info/savings-goals.client";
import { SavingsNotes } from "../../components/info/savings-notes";
import { SavingsPlanEditor } from "../../components/info/savings-plan-editor.client";
import { SavingsSummary } from "../../components/info/savings-summary";
import { MonthSelectorClient } from "../../components/layout/month-selector.client";
import { PageLayout } from "../../components/layout/page-layout";
import { EmptyState } from "../../components/ui/empty-state";
import { formatMonth } from "../../lib/format";
import { waitForRuntimeData } from "../../lib/runtime-rendering";
import {
  buildGoalViews,
  buildMonthPlan,
  getLastForecastMonth,
  getUpcomingCardPayments,
  isNisa,
  projectBalance,
} from "../../lib/savings";
import { loadSavings } from "../../lib/savings-config";
import { buildGroupPath } from "../../lib/url";

export async function SavingsContent({ month, groupId }: { month?: string; groupId?: string }) {
  if (month !== undefined && !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) notFound();
  await waitForRuntimeData();
  const today = getJstTodayIsoDate();
  const currentMonth = today.slice(0, 7);
  const shown = month ?? currentMonth;
  const [savings, data, pastMonths] = await Promise.all([
    loadSavings(),
    getSavingsData(today, groupId),
    getAvailableMonths(groupId),
  ]);

  if (savings.source === "invalid") {
    return (
      <PageLayout title="Savings">
        <EmptyState
          icon={PiggyBank}
          title="Savings file not readable"
          message="data/savings.json is not valid. Fix or remove the file."
        />
      </PageLayout>
    );
  }

  const { config } = savings;
  const lastForecastMonth = getLastForecastMonth(today);
  const lastCardMonth = getUpcomingCardPayments(config.bills, lastForecastMonth).at(-1)?.month;
  const lastMonth = lastCardMonth ?? lastForecastMonth;
  const months = pastMonths.map((item) => item.month).filter((item) => item < currentMonth);
  for (let next = currentMonth; next <= lastMonth; next = shiftYearMonthKey(next, 1)) {
    months.push(next);
  }
  months.sort().reverse();
  if (!months.includes(shown)) notFound();

  const planFor = (key: string) => buildMonthPlan({ config, ...data, month: key, today });
  const forecast = [0, 1, 2].map((offset) => planFor(shiftYearMonthKey(currentMonth, offset)));
  const plan = forecast.find((item) => item.month === shown) ?? planFor(shown);
  const balance = projectBalance({
    config,
    plans: forecast,
    balance: data.bankBalance,
    today,
  }).find((item) => item.month === shown);
  const goals = buildGoalViews({
    config,
    month: shown,
    today,
    isMonthConfirmed: (key) =>
      key < currentMonth || (key === currentMonth && forecast[0].isConfirmed),
  });
  const assignments = config.assignments[shown] ?? {};
  const assigned = Object.values(assignments).reduce((sum, { amount }) => sum + amount, 0);
  const upcoming = shown >= currentMonth ? getUpcomingCardPayments(config.bills, shown) : [];
  const canEdit = process.env.NEXT_PUBLIC_STATIC_DEMO_BUILD !== "true";
  const { income, bills } = config;

  return (
    <PageLayout
      title={`Savings - ${formatMonth(shown)}`}
      options={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <MonthSelectorClient
            currentMonth={shown}
            availableMonths={months}
            basePath={buildGroupPath(groupId, "savings")}
          />
          {canEdit && (
            <SavingsPlanEditor
              income={income}
              bills={bills}
              balance={config.balance}
              revision={config.revision}
              month={shown < currentMonth ? currentMonth : shown}
            />
          )}
        </div>
      }
    >
      <SavingsBalance bankBalance={data.bankBalance} cardDebt={data.cardDebt} balance={balance} />
      <SavingsSummary plan={plan} assigned={assigned} />

      {shown >= currentMonth && (
        <SavingsNotes
          today={today}
          left={plan.isBeyondForecast ? null : plan.left}
          assigned={assigned}
          rule={config.balance}
          balance={balance}
          cashGoals={goals
            .filter(({ kind }) => !isNisa(kind))
            .reduce((sum, { available }) => sum + available, 0)}
          cashAfterCards={data.bankBalance - data.cardDebt}
        />
      )}

      <SavingsGoals
        key={shown}
        goals={goals}
        storedGoals={config.goals}
        assignments={assignments}
        withdrawals={config.withdrawals}
        revision={config.revision}
        month={shown}
        today={today}
        left={plan.left}
        canAssign={!plan.isBeyondForecast}
        canEdit={canEdit}
      />

      <SavingsCardPayments payments={upcoming} />
    </PageLayout>
  );
}
