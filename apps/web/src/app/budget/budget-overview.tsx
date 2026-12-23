import { getJstTodayIsoDate } from "@mf-dashboard/date-utils";
import { getBudgetExpenses } from "@mf-dashboard/db/queries/budget";
import { BudgetCard } from "../../components/info/budget-card";
import { buildBudgetView } from "../../lib/budget";
import { loadBudget } from "../../lib/budget-config";
import { buildGroupPath } from "../../lib/url";

/** This month's budget for the dashboard. */
export async function BudgetOverview({ groupId }: { groupId?: string }) {
  const [budget, rows] = await Promise.all([loadBudget(), getBudgetExpenses(groupId)]);
  if (budget.source === "invalid" || rows.length === 0) return null;

  const today = getJstTodayIsoDate();
  const view = buildBudgetView({ rows, config: budget.config, month: today.slice(0, 7), today });
  return <BudgetCard view={view} href={buildGroupPath(groupId, "budget")} />;
}
