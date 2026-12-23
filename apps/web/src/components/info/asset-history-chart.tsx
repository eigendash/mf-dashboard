import { getAssetHistoryWithCategories } from "@mf-dashboard/db";
import { LineChart } from "lucide-react";
import { EmptyState } from "../ui/empty-state";
import { AssetHistoryChartClient } from "./asset-history-chart.client";

interface AssetHistoryChartProps {
  groupId?: string;
}

export async function AssetHistoryChart({ groupId }: AssetHistoryChartProps) {
  const data = (await getAssetHistoryWithCategories({ groupId }))
    .filter((h) => /^\d{4}-\d{2}-\d{2}$/.test(h.date))
    .reverse();

  if (data.length === 0) {
    return <EmptyState icon={LineChart} title="Asset History" />;
  }

  return <AssetHistoryChartClient data={data} />;
}
