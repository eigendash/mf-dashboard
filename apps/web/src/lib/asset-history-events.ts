export interface AssetHistoryDay {
  date: string;
  totalAssets: number;
  categories: Record<string, number>;
}

export interface NewlyRecordedAssets {
  date: string;
  /** Categories recorded for the first time that day. */
  categories: string[];
  /** What those categories were worth that day. */
  amount: number;
}

const MIN_SHARE_OF_TOTAL = 0.05;
const MIN_SHARE_LISTED = 0.01;
const MIN_SHARE_EXPLAINED = 0.5;

/**
 * Days when a listed asset category appears for the first time and lifts the total with it. That
 * is what linking an account looks like. Buying funds with cash is not reported, because the total
 * barely moves. `data` is daily and oldest first.
 */
export function findNewlyRecordedAssets(data: readonly AssetHistoryDay[]): NewlyRecordedAssets[] {
  const events: NewlyRecordedAssets[] = [];
  const seen = new Set<string>();
  data.forEach((day, index) => {
    const added = Object.entries(day.categories).filter(
      ([name, amount]) => amount > 0 && !seen.has(name),
    );
    added.forEach(([name]) => seen.add(name));
    if (index === 0) return;

    const listed = added.filter(([, value]) => value >= day.totalAssets * MIN_SHARE_LISTED);
    const amount = listed.reduce((sum, [, value]) => sum + value, 0);
    const increase = day.totalAssets - data[index - 1].totalAssets;
    if (
      amount >= day.totalAssets * MIN_SHARE_OF_TOTAL &&
      increase >= amount * MIN_SHARE_EXPLAINED
    ) {
      events.push({ date: day.date, categories: listed.map(([name]) => name), amount });
    }
  });
  return events;
}
