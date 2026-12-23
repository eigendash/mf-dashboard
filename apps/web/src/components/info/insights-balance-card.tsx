import type { AnalyticsMetrics, AnalyticsInsights } from "@mf-dashboard/db";
import { Wallet } from "lucide-react";
import { formatCurrency, formatPercent } from "../../lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { MetricLabel } from "../ui/metric-label";

interface InsightsBalanceCardProps {
  metrics: AnalyticsMetrics;
  insights: AnalyticsInsights | null;
}

function balanceColor(value: number) {
  return value >= 0 ? "text-balance-positive" : "text-balance-negative";
}

export function InsightsBalanceCard({ metrics, insights }: InsightsBalanceCardProps) {
  const last3 = metrics.balance.trend.slice(-3);
  const threeMonthAvgBalance =
    last3.length > 0 ? Math.round(last3.reduce((s, m) => s + m.balance, 0) / last3.length) : 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle icon={Wallet}>Income & Expense Balance</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <MetricLabel title="Avg. Monthly Income" />
            <div className="text-xl font-semibold text-income">
              {formatCurrency(metrics.balance.monthlyIncome)}
            </div>
          </div>
          <div>
            <MetricLabel title="Avg. Monthly Expenses" />
            <div className="text-xl font-semibold text-expense">
              {formatCurrency(metrics.balance.monthlyExpense)}
            </div>
          </div>
          <div>
            <MetricLabel
              title="Savings Rate"
              description={
                <div className="space-y-1">
                  <div className="font-medium">
                    (Avg. monthly income − avg. monthly expenses) ÷ avg. monthly income × 100
                  </div>
                  <div>
                    Share of income that you are able to save. 20% or more is considered ideal.
                  </div>
                </div>
              }
            />
            <div className={`text-xl font-semibold ${balanceColor(metrics.balance.savingsRate)}`}>
              {formatPercent(metrics.balance.savingsRate)}
            </div>
          </div>
          <div>
            <MetricLabel
              title="3-Month Avg. Net Income"
              description="Average net income (income − expenses) over the last 3 months."
            />
            <div className={`text-xl font-semibold ${balanceColor(threeMonthAvgBalance)}`}>
              {formatCurrency(threeMonthAvgBalance)}
            </div>
          </div>
        </div>
        {insights?.balance && (
          <p className="text-sm text-muted-foreground border-t pt-4">{insights.balance}</p>
        )}
      </CardContent>
    </Card>
  );
}
