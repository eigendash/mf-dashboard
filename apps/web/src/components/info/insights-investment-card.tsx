import type { AnalyticsMetrics, AnalyticsInsights } from "@mf-dashboard/db";
import { TrendingUp } from "lucide-react";
import { formatCurrency, formatPercent } from "../../lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { MetricLabel } from "../ui/metric-label";

interface InsightsInvestmentCardProps {
  metrics: AnalyticsMetrics;
  insights: AnalyticsInsights | null;
}

function balanceColor(value: number) {
  return value >= 0 ? "text-balance-positive" : "text-balance-negative";
}

export function InsightsInvestmentCard({ metrics, insights }: InsightsInvestmentCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle icon={TrendingUp}>Investment Performance</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <MetricLabel title="Total Investments" />
            <div className="text-xl font-semibold">
              {formatCurrency(metrics.investment.totalInvestment)}
            </div>
          </div>
          <div>
            <MetricLabel
              title="Unrealized Gain/Loss"
              description="Difference between current market value and acquisition cost. Not realized until sold."
            />
            <div
              className={`text-xl font-semibold ${balanceColor(metrics.investment.totalUnrealizedGain)}`}
            >
              {formatCurrency(metrics.investment.totalUnrealizedGain)}
            </div>
          </div>
          <div>
            <MetricLabel
              title="Unrealized Gain/Loss Rate"
              description="Unrealized gain/loss ÷ acquisition cost × 100. Return relative to invested principal."
            />
            <div
              className={`text-xl font-semibold ${balanceColor(metrics.investment.totalUnrealizedGainPct)}`}
            >
              {formatPercent(metrics.investment.totalUnrealizedGainPct)}
            </div>
          </div>
          <div>
            <MetricLabel
              title="Holdings Diversification"
              description="Rates how evenly value is spread across holdings on a 0-100 scale. Higher means less concentration in specific holdings. Does not account for regional or sector diversification."
            />
            <div className="text-xl font-semibold">
              {metrics.investment.diversificationScore}/100
            </div>
          </div>
        </div>
        {insights?.investment && (
          <p className="text-sm text-muted-foreground border-t pt-4">{insights.investment}</p>
        )}
      </CardContent>
    </Card>
  );
}
