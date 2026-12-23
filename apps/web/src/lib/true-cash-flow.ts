import { generateMonthRange } from "@mf-dashboard/db";
import type { RecategorisedEntry } from "@mf-dashboard/db/queries/recategorised";
import type { CategoryData } from "../components/info/category-breakdown/types";
import { groupAndSum } from "./aggregation";
import { formatMonth } from "./format";

type EntryType = RecategorisedEntry["type"];

export function sumAmounts(entries: readonly RecategorisedEntry[], type: EntryType): number {
  return entries.reduce((sum, entry) => (entry.type === type ? sum + entry.amount : sum), 0);
}

/** Every month between the first and last entry, newest first, including months without entries. */
export function summarizeMonths(
  entries: readonly RecategorisedEntry[],
): Array<{ month: string; totalIncome: number; totalExpense: number }> {
  if (entries.length === 0) return [];

  const totals = new Map<string, { totalIncome: number; totalExpense: number }>();
  for (const entry of entries) {
    const month = entry.date.slice(0, 7);
    const total = totals.get(month) ?? { totalIncome: 0, totalExpense: 0 };
    if (entry.type === "income") total.totalIncome += entry.amount;
    else total.totalExpense += entry.amount;
    totals.set(month, total);
  }

  const present = [...totals.keys()].sort();
  const months = generateMonthRange(present[0], present[present.length - 1]);
  return months.map((key) => ({
    month: key,
    ...(totals.get(key) ?? { totalIncome: 0, totalExpense: 0 }),
  }));
}

function groupEntries(
  entries: readonly RecategorisedEntry[],
  categoryOf: (entry: RecategorisedEntry) => string,
  subCategoryOf: (entry: RecategorisedEntry) => string,
): CategoryData[] {
  const groups = new Map<string, Map<string, RecategorisedEntry[]>>();
  for (const entry of entries) {
    // Zero rows (for example fully refunded purchases) would only add empty lines.
    if (entry.amount === 0) continue;
    const subGroups = groups.get(categoryOf(entry)) ?? new Map<string, RecategorisedEntry[]>();
    groups.set(categoryOf(entry), subGroups);
    subGroups.set(subCategoryOf(entry), [...(subGroups.get(subCategoryOf(entry)) ?? []), entry]);
  }

  return [...groups]
    .map(([category, subGroups]) => {
      const subCategories = [...subGroups]
        .map(([subCategory, items]) => ({
          subCategory,
          amount: items.reduce((sum, item) => sum + item.amount, 0),
          transactions: items
            .map(({ date, description, amount }) => ({ date, description, amount }))
            .sort((a, b) => b.amount - a.amount),
        }))
        .sort((a, b) => b.amount - a.amount);
      return {
        category,
        amount: subCategories.reduce((sum, sub) => sum + sub.amount, 0),
        subCategories,
      };
    })
    .sort((a, b) => b.amount - a.amount);
}

/** Category totals with drill-down: expenses by description, income by Money Forward sub-category. */
export function buildCategoryData(
  entries: readonly RecategorisedEntry[],
  type: EntryType,
): CategoryData[] {
  return groupEntries(
    entries.filter((entry) => entry.type === type),
    (entry) => entry.category,
    (entry) =>
      type === "income" ? (entry.subCategory ?? "未分類") : entry.description || "内容なし",
  );
}

/** "2025-04 Trip A" -> "Trip A, Apr 2025" */
function formatTripName(name: string): string {
  const match = /^(\d{4}-(?:0[1-9]|1[0-2])) (.+)$/.exec(name);
  return match ? `${match[2]}, ${formatMonth(match[1])}` : name;
}

/** Cost per trip, newest trip first (trip names start with their year and month). */
export function buildTripData(entries: readonly RecategorisedEntry[]): CategoryData[] {
  return groupEntries(
    entries.filter((entry) => entry.type === "expense" && entry.trip !== null),
    (entry) => entry.trip ?? "",
    (entry) => entry.tripSpendType ?? entry.category,
  )
    .sort((a, b) => b.category.localeCompare(a.category))
    .map((trip) => ({ ...trip, category: formatTripName(trip.category) }));
}

/** Net spending per day. Days that net to zero or less have nothing to shade. */
export function buildDailySpending(
  entries: readonly RecategorisedEntry[],
): Array<{ date: string; amount: number }> {
  const daily = groupAndSum(
    entries.filter((entry) => entry.type === "expense"),
    (entry) => entry.date,
    (entry) => entry.amount,
  );
  return [...daily].map(([date, amount]) => ({ date, amount })).filter((day) => day.amount > 0);
}
