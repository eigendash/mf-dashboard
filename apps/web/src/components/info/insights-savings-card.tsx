import type { AnalyticsMetrics, AnalyticsInsights } from "@mf-dashboard/db";
import { PiggyBank } from "lucide-react";
import { formatCurrency, formatPercent } from "../../lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { MetricLabel } from "../ui/metric-label";

interface InsightsSavingsCardProps {
  metrics: AnalyticsMetrics;
  insights: AnalyticsInsights | null;
}

export function InsightsSavingsCard({ metrics, insights }: InsightsSavingsCardProps) {
  const growthColor =
    metrics.growth.monthlyGrowthRate >= 0 ? "text-balance-positive" : "text-balance-negative";

  return (
    <Card>
      <CardHeader>
        <CardTitle icon={PiggyBank}>Savings Health</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <MetricLabel
              title="Liquid Assets"
              description="Total of assets that can be converted to cash quickly, such as deposits and cash, crypto assets, and e-money / prepaid balances."
            />
            <div className="text-xl font-semibold">
              {formatCurrency(metrics.savings.liquidAssets)}
            </div>
          </div>
          <div>
            <MetricLabel
              title="Emergency Fund"
              description={
                <div className="space-y-1">
                  <div className="font-medium">
                    (Liquid assets − card balances) ÷ avg. monthly expenses
                  </div>
                  <div>
                    Shows how many months you could live on your cash and deposits, after paying off
                    your cards, if your income dropped to zero. 6 months or more is generally
                    recommended.
                  </div>
                </div>
              }
            />
            <div className="text-xl font-semibold">
              {metrics.savings.emergencyFundMonths.toFixed(1)} months
            </div>
          </div>
          <div>
            <MetricLabel
              title="Liquidity Ratio"
              description="Liquid assets ÷ total assets × 100. Shows the share of assets that can be quickly converted to cash."
            />
            <div className="text-xl font-semibold">
              {metrics.savings.totalAssets > 0
                ? formatPercent((metrics.savings.liquidAssets / metrics.savings.totalAssets) * 100)
                : "—"}
            </div>
          </div>
          <div>
            <MetricLabel
              title="Monthly Growth Rate"
              description="Average monthly change in total assets over the last 12 months. Accounts linked in that time are not counted as growth."
            />
            <div className={`text-xl font-semibold ${growthColor}`}>
              {formatPercent(metrics.growth.monthlyGrowthRate * 100)}
            </div>
          </div>
        </div>
        {insights?.savings && (
          <p className="text-sm text-muted-foreground border-t pt-4">{insights.savings}</p>
        )}
      </CardContent>
    </Card>
  );
}
