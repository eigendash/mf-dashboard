import { getAssetBreakdownByCategory, getCategoryChangesForPeriod } from "@mf-dashboard/db";
import { PieChart } from "lucide-react";
import { EmptyState } from "../ui/empty-state";
import { AssetBreakdownChartClient } from "./asset-breakdown-chart.client";

interface AssetBreakdownChartProps {
  className?: string;
  groupId?: string;
}

export async function AssetBreakdownChart({ className, groupId }: AssetBreakdownChartProps) {
  const data = await getAssetBreakdownByCategory(groupId);

  if (data.length === 0) {
    return <EmptyState icon={PieChart} title="Asset Allocation" />;
  }

  const dailyChanges = await getCategoryChangesForPeriod("daily", groupId);
  const weeklyChanges = await getCategoryChangesForPeriod("weekly", groupId);
  const monthlyChanges = await getCategoryChangesForPeriod("monthly", groupId);

  return (
    <AssetBreakdownChartClient
      data={data}
      dailyChanges={dailyChanges}
      weeklyChanges={weeklyChanges}
      monthlyChanges={monthlyChanges}
      className={className}
    />
  );
}
