export type Period = "1m" | "3m" | "6m" | "1y" | "all";

export const CHART_INITIAL_DIMENSION = { width: 1, height: 1 };

export const CHART_PERIOD_OPTIONS: { value: Period; label: string }[] = [
  { value: "1m", label: "1M" },
  { value: "3m", label: "3M" },
  { value: "6m", label: "6M" },
  { value: "1y", label: "1Y" },
  { value: "all", label: "All" },
];

export type ComparisonPeriod = "daily" | "weekly" | "monthly";

export const COMPARISON_PERIOD_OPTIONS: { value: ComparisonPeriod; label: string }[] = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

export function getCutoffDate(period: Period, now: Date = new Date()): Date | null {
  switch (period) {
    case "1m":
      return new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
    case "3m":
      return new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
    case "6m":
      return new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());
    case "1y":
      return new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
    case "all":
      return null;
  }
}

export function filterDataByPeriod<T extends { date: string }>(
  data: T[],
  period: Period,
  now: Date = new Date(),
): T[] {
  const cutoffDate = getCutoffDate(period, now);

  let filtered = cutoffDate ? data.filter((d) => new Date(d.date) >= cutoffDate) : data;

  if (period !== "1m") {
    const monthlyData = new Map<string, T>();

    for (const point of filtered) {
      const monthKey = point.date.slice(0, 7);
      if (!monthlyData.has(monthKey) || point.date > monthlyData.get(monthKey)!.date) {
        monthlyData.set(monthKey, point);
      }
    }

    filtered = Array.from(monthlyData.values()).sort((a, b) => a.date.localeCompare(b.date));
  }

  return filtered;
}

/** Round axis ticks around zero, so that zero itself is always one of them. */
export function buildZeroBasedTicks(min: number, max: number, target = 5): number[] {
  const low = Math.min(min, 0);
  const high = Math.max(max, 0);
  if (low === high) return [0];
  const rough = (high - low) / target;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rough)));
  const step = ([1, 2, 2.5, 5].find((n) => n * magnitude >= rough) ?? 10) * magnitude;
  const first = Math.floor(low / step);
  const last = Math.ceil(high / step);
  // "+ 0" turns -0 into 0.
  return Array.from({ length: last - first + 1 }, (_, index) => (first + index) * step + 0);
}
