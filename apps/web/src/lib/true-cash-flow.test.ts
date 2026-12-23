import type { RecategorisedEntry } from "@mf-dashboard/db/queries/recategorised";
import { describe, expect, it } from "vitest";
import {
  buildCategoryData,
  buildDailySpending,
  buildTripData,
  sumAmounts,
  summarizeMonths,
} from "./true-cash-flow";

let nextId = 1;
function entry(overrides: Partial<RecategorisedEntry>): RecategorisedEntry {
  return {
    id: nextId++,
    date: "2025-01-10",
    amount: 100,
    type: "expense",
    category: "Category A",
    subCategory: null,
    description: "Shop A",
    accountName: "Card A",
    trip: null,
    tripSpendType: null,
    ...overrides,
  };
}

describe("summarizeMonths", () => {
  it("nets offsets and fills months without entries across a year boundary", () => {
    const entries = [
      entry({ date: "2026-01-05", amount: 300, type: "income" }),
      entry({ date: "2025-11-05", amount: 500 }),
      entry({ date: "2025-11-06", amount: -200 }),
    ];

    expect(summarizeMonths(entries)).toEqual([
      { month: "2026-01", totalIncome: 300, totalExpense: 0 },
      { month: "2025-12", totalIncome: 0, totalExpense: 0 },
      { month: "2025-11", totalIncome: 0, totalExpense: 300 },
    ]);
    expect(sumAmounts(entries, "expense")).toBe(300);
    expect(sumAmounts(entries, "income")).toBe(300);
  });

  it("returns nothing without entries", () => {
    expect(summarizeMonths([])).toEqual([]);
  });
});

describe("buildCategoryData", () => {
  it("groups expenses by description, nets offsets and skips zero rows", () => {
    const data = buildCategoryData(
      [
        entry({ amount: 100 }),
        entry({ amount: 50 }),
        entry({ amount: -30, description: "Offset" }),
        entry({ amount: 0, description: "Refunded", category: "Category B" }),
        entry({ amount: 900, type: "income" }),
      ],
      "expense",
    );

    expect(data).toMatchObject([
      {
        category: "Category A",
        amount: 120,
        subCategories: [
          { subCategory: "Shop A", amount: 150, transactions: [{ amount: 100 }, { amount: 50 }] },
          { subCategory: "Offset", amount: -30 },
        ],
      },
    ]);
  });

  it("groups income by sub-category", () => {
    const data = buildCategoryData(
      [
        entry({ type: "income", category: "収入", subCategory: "給与" }),
        entry({ type: "income", category: "収入" }),
      ],
      "income",
    );
    expect(data[0].subCategories?.map((sub) => sub.subCategory)).toEqual(["給与", "未分類"]);
  });
});

describe("buildTripData", () => {
  it("lists the newest trip first and falls back to the category as spend type", () => {
    const data = buildTripData([
      entry({ trip: "2025-04 Trip A", amount: 900, tripSpendType: "Food" }),
      entry({ trip: "2025-08 Trip B", amount: 100 }),
      entry({ amount: 5000 }),
    ]);

    expect(data).toMatchObject([
      { category: "Trip B, Aug 2025", amount: 100, subCategories: [{ subCategory: "Category A" }] },
      { category: "Trip A, Apr 2025", amount: 900, subCategories: [{ subCategory: "Food" }] },
    ]);
  });
});

describe("buildDailySpending", () => {
  it("sums expenses per day and drops days that net to zero or less", () => {
    expect(
      buildDailySpending([
        entry({ date: "2025-01-01", amount: 100 }),
        entry({ date: "2025-01-01", amount: -40 }),
        entry({ date: "2025-01-02", amount: -40 }),
        entry({ date: "2025-01-03", type: "income" }),
      ]),
    ).toEqual([{ date: "2025-01-01", amount: 60 }]);
  });
});
