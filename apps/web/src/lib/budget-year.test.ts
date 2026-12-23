import type { BudgetExpenseRow } from "@mf-dashboard/db/queries/budget";
import { describe, expect, it } from "vitest";
import type { BudgetConfig } from "./budget";
import { budgetYearHref, buildBudgetYear } from "./budget-year";

const config: BudgetConfig = {
  version: 1,
  lines: [
    {
      id: "food",
      label: "Food",
      limit: 2000,
      previousLimits: [{ until: "2025-01", limit: 1000 }],
      mode: "monthly",
      group: "day-to-day",
      rules: [{ category: "Food" }],
    },
    {
      id: "other",
      label: "Other",
      limit: 1000,
      mode: "monthly",
      group: "day-to-day",
      rules: [],
      catchAll: true,
    },
  ],
};

const row = (
  id: number | undefined,
  date: string,
  amount: number,
  category: string | null = "Food",
) =>
  ({
    id,
    month: date.slice(0, 7),
    date,
    category,
    subCategory: null,
    description: "Shop A",
    amount,
    accountName: "Card A",
  }) satisfies BudgetExpenseRow;

const rows = [
  row(1, "2024-12-31", 700),
  row(2, "2025-01-01", 1500),
  row(3, "2025-03-05", 400),
  row(4, "2025-03-06", 900, "Unknown"),
  row(5, "2025-04-01", 800),
  row(undefined, "2025-03-01", 300, null),
];

const build = (lineId: string, year: string, today = "2025-03-10") =>
  buildBudgetYear({ rows, config, lineId, year, today });

describe("buildBudgetYear", () => {
  it("lists only the line's expenses of the year, without future months", () => {
    const view = build("food", "2025")!;
    expect(view.transactions.map(({ id }) => id)).toEqual([2, 3]);
    expect(view.transactions.reduce((total, item) => total + item.amount, 0)).toBe(
      view.line.year.spent,
    );
    expect(view.years).toEqual(["2025", "2024"]);
  });

  it("shows the part of the Money Forward category that the line covers", () => {
    const detailed = [{ ...rows[1], subCategory: "Bakery" }, rows[2]];
    const view = buildBudgetYear({
      rows: detailed,
      config,
      lineId: "food",
      year: "2025",
      today: "2025-03-10",
    })!;
    expect(view.transactions.map(({ category }) => category)).toEqual(["Bakery", "Food"]);
  });

  it("returns twelve months, each judged by the limit it had", () => {
    const { months } = build("food", "2025")!;
    expect(months).toHaveLength(12);
    expect(months[0]).toEqual({ month: "2025-01", spent: 1500, limit: 1000, status: "over" });
    expect(months[2]).toMatchObject({ spent: 400, limit: 2000, status: "within" });
    expect(months[3]).toMatchObject({ month: "2025-04", spent: 0, status: "no-data" });
  });

  it("covers the whole of a finished year", () => {
    const view = build("food", "2024")!;
    expect(view.isCurrentYear).toBe(false);
    expect(view.transactions.map(({ id }) => id)).toEqual([1]);
    expect(view.line.year.spent).toBe(700);
  });

  it("keeps summed transfers in the catch-all line under a unique id", () => {
    const { transactions } = build("other", "2025")!;
    expect(transactions.map(({ id }) => id)).toEqual([4, -202503]);
    expect(transactions[1].description).toBe("Transfers this month");
  });

  it("rejects an unknown line or a year without data", () => {
    expect(build("missing", "2025")).toBeNull();
    expect(build("food", "2020")).toBeNull();
    expect(build("food", "2026")).toBeNull();
  });
});

it("builds a safe address for any line id", () => {
  expect(budgetYearHref("/budget", "a/b c", "2025")).toBe("/budget/category/a%2Fb%20c/2025/");
});
