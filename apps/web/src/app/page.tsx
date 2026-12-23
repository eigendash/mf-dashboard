import type { Metadata } from "next";
import { AssetBreakdownChart } from "../components/info/asset-breakdown-chart";
import { AssetHistoryChart } from "../components/info/asset-history-chart";
import { MonthlyBalanceCard } from "../components/info/monthly-balance-card";
import { MonthlyIncomeExpenseChart } from "../components/info/monthly-income-expense-chart";
import { NetWorthSummary } from "../components/info/net-worth-summary";
import { PageLayout } from "../components/layout/page-layout";
import { BudgetOverview } from "./budget/budget-overview";

export const metadata: Metadata = {
  // The root page does not get the layout's title template.
  title: { absolute: "Dashboard | MoneyForward Me Dashboard" },
};

export async function DashboardContent({ groupId }: { groupId?: string }) {
  return (
    <PageLayout title="Dashboard">
      <NetWorthSummary groupId={groupId} />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <MonthlyBalanceCard groupId={groupId} />
        <BudgetOverview groupId={groupId} />
      </div>

      <MonthlyIncomeExpenseChart groupId={groupId} />

      <AssetHistoryChart groupId={groupId} />

      <AssetBreakdownChart groupId={groupId} />
    </PageLayout>
  );
}

export default function DashboardPage() {
  return <DashboardContent />;
}
