import { getLatestAnalytics } from "@mf-dashboard/db";
import { Lightbulb } from "lucide-react";
import { InsightsBalanceCard } from "../../components/info/insights-balance-card";
import { InsightsHealthScoreCard } from "../../components/info/insights-health-score-card";
import { InsightsInvestmentCard } from "../../components/info/insights-investment-card";
import { InsightsLiabilityCard } from "../../components/info/insights-liability-card";
import { InsightsSavingsCard } from "../../components/info/insights-savings-card";
import { InsightsSpendingCard } from "../../components/info/insights-spending-card";
import { PageLayout } from "../../components/layout/page-layout";
import { Card, CardContent } from "../../components/ui/card";
import { formatDate } from "../../lib/format";

interface InsightsContentProps {
  groupId?: string;
}

export async function InsightsContent({ groupId }: InsightsContentProps) {
  const analytics = await getLatestAnalytics(groupId);

  if (!analytics) {
    return (
      <PageLayout title="Financial Insights">
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            <Lightbulb className="mx-auto h-12 w-12 mb-4 opacity-50" />
            <p>No analysis data available.</p>
            <p className="text-sm mt-2">Run the crawler to enable financial analysis.</p>
          </CardContent>
        </Card>
      </PageLayout>
    );
  }

  const { metrics, insights, date } = analytics;

  return (
    <PageLayout
      title="Financial Insights"
      options={
        date && (
          <span className="text-sm text-muted-foreground">Analyzed on: {formatDate(date)}</span>
        )
      }
    >
      {insights?.summary && (
        <Card>
          <CardContent className="pt-4 sm:pt-6">
            <p className="max-w-prose text-sm leading-relaxed">{insights.summary}</p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <InsightsSavingsCard metrics={metrics} insights={insights} />
        <InsightsHealthScoreCard metrics={metrics} />
        <InsightsBalanceCard metrics={metrics} insights={insights} />
        <InsightsSpendingCard metrics={metrics} insights={insights} />
        <InsightsInvestmentCard metrics={metrics} insights={insights} />
        <InsightsLiabilityCard metrics={metrics} insights={insights} />
      </div>
    </PageLayout>
  );
}
