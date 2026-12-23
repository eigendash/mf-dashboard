import {
  getAssetBreakdownByCategory,
  getLatestTotalAssets,
  getLiabilityBreakdownByCategory,
} from "@mf-dashboard/db";
import { AmountDisplay } from "../ui/amount-display";
import { Card, CardContent } from "../ui/card";
import { MetricLabel } from "../ui/metric-label";

const CASH_CATEGORY = "預金・現金";

interface NetWorthSummaryViewProps {
  totalAssets: number;
  cash: number;
  liabilities: number;
}

/** Net assets first: total assets alone hide what is owed. */
export function NetWorthSummaryView({ totalAssets, cash, liabilities }: NetWorthSummaryViewProps) {
  const net = totalAssets - liabilities;
  const items = [
    { title: "Cash", amount: cash },
    { title: "Investments & other", amount: totalAssets - cash },
    // Shown as a deduction, so the three figures add up to net assets.
    { title: "Debt", amount: -liabilities },
  ];
  return (
    <Card>
      <CardContent className="grid grid-cols-2 gap-6 pt-4 sm:pt-6 lg:grid-cols-4">
        <div>
          <MetricLabel title="Net assets" description="Everything you own minus what you owe." />
          <AmountDisplay
            amount={net}
            size="2xl"
            weight="semibold"
            className={net < 0 ? "text-3xl text-balance-negative" : "text-3xl"}
          />
        </div>
        {items.map(({ title, amount }) => (
          <div key={title}>
            <MetricLabel title={title} />
            <AmountDisplay
              amount={amount}
              size="xl"
              weight="semibold"
              className={amount < 0 ? "text-balance-negative" : undefined}
            />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export async function NetWorthSummary({ groupId }: { groupId?: string }) {
  const [totalAssets, assets, liabilities] = await Promise.all([
    getLatestTotalAssets(groupId),
    getAssetBreakdownByCategory(groupId),
    getLiabilityBreakdownByCategory(groupId),
  ]);
  if (totalAssets === null) return null;

  return (
    <NetWorthSummaryView
      totalAssets={totalAssets}
      cash={assets.find(({ category }) => category.startsWith(CASH_CATEGORY))?.amount ?? 0}
      liabilities={liabilities.reduce((sum, { amount }) => sum + amount, 0)}
    />
  );
}
