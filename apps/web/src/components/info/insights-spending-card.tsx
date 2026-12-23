import type { AnalyticsMetrics, AnalyticsInsights } from "@mf-dashboard/db";
import { ShoppingCart } from "lucide-react";
import { formatCurrency, formatPercent } from "../../lib/format";
import { displayLabel } from "../../lib/i18n-labels";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { MetricLabel } from "../ui/metric-label";

interface InsightsSpendingCardProps {
  metrics: AnalyticsMetrics;
  insights: AnalyticsInsights | null;
}

export function InsightsSpendingCard({ metrics, insights }: InsightsSpendingCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle icon={ShoppingCart}>Spending Patterns</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          {metrics.spending.topCategories.length > 0 && (
            <div className="space-y-2">
              <MetricLabel
                title="Top 3 Expenses"
                description="The 3 categories with the highest total expenses over the last 12 months."
              />
              {metrics.spending.topCategories.slice(0, 3).map((cat) => (
                <div key={cat.category} className="flex items-center justify-between text-sm">
                  <span>{displayLabel(cat.category)}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-expense">{formatCurrency(cat.amount)}</span>
                    <span className="text-xs text-muted-foreground w-10 text-right">
                      {formatPercent(cat.pct)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
          {metrics.spending.anomalies.length > 0 && (
            <div className="space-y-2">
              <MetricLabel
                title="Anomaly Detection"
                description="Categories that deviate significantly from their historical average. A deviation of 2 or more standard deviations is flagged as anomalous."
              />
              {metrics.spending.anomalies.map((a) => (
                <div
                  key={a.category}
                  className="flex items-center justify-between text-sm text-balance-negative"
                >
                  <span>{displayLabel(a.category)}</span>
                  <span>{formatCurrency(a.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        {insights?.spending && (
          <p className="text-sm text-muted-foreground border-t pt-4">{insights.spending}</p>
        )}
      </CardContent>
    </Card>
  );
}
