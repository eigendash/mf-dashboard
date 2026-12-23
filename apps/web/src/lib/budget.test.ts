import type { BudgetExpenseRow } from "@mf-dashboard/db/queries/budget";
import { describe, expect, it } from "vitest";
import {
  buildBudgetView,
  changeLimit,
  findBudgetLine,
  limitForMonth,
  type BudgetConfig,
  type BudgetLine,
} from "./budget";

const line = (id: string, values: Partial<BudgetLine> = {}): BudgetLine => ({
  id,
  label: id,
  limit: 1000,
  mode: "monthly",
  group: "day-to-day",
  rules: [],
  ...values,
});

const config: BudgetConfig = {
  version: 1,
  lines: [
    line("food", { limit: 3000, rules: [{ category: "Food" }] }),
    line("out", { rules: [{ category: "Food", subCategory: "Out" }] }),
    line("travel", { mode: "yearly", rules: [{ category: "Travel" }] }),
    line("home", {
      limit: 8000,
      group: "fixed",
      rules: [{ category: "Home" }, { category: "Phone", description: "fibre" }],
    }),
    line("other", { rules: [{ category: "Phone" }], catchAll: true }),
  ],
};

const row = (
  date: string,
  amount: number,
  category: string | null = "Food",
  subCategory: string | null = null,
  description: string | null = null,
): BudgetExpenseRow => ({
  month: date.slice(0, 7),
  date,
  category,
  subCategory,
  description,
  amount,
});

const view = (rows: BudgetExpenseRow[], month = "2025-03", today = "2025-03-10") =>
  buildBudgetView({ rows, config, month, today });

const find = (month: string, rows: BudgetExpenseRow[], id: string, today?: string) =>
  view(rows, month, today).lines.find((item) => item.id === id)!;

describe("findBudgetLine", () => {
  const match = (category: string | null, subCategory?: string, description?: string) =>
    findBudgetLine(row("2025-01-01", 1, category, subCategory, description), config.lines).id;

  it("prefers the most specific rule", () => {
    expect(match("Food")).toBe("food");
    expect(match("Food", "Out")).toBe("out");
    expect(match("Phone")).toBe("other");
    expect(match("Phone", undefined, "ＦＩＢＲＥ monthly")).toBe("home");
  });

  it("sends anything unmatched to the catch-all line", () => {
    expect(match("Unknown")).toBe("other");
    expect(match(null)).toBe("other");
  });
});

describe("buildBudgetView", () => {
  it("drops nothing: line totals add up to the rows", () => {
    const rows = [
      row("2025-03-01", 100),
      row("2025-03-02", 200, "Unknown"),
      row("2025-03-03", 300, null),
    ];
    const total = view(rows).lines.reduce((sum, item) => sum + item.spent, 0);
    expect(total).toBe(600);
  });

  it.each([
    [3000, "within"],
    [3001, "over"],
  ] as const)("marks a finished month spending %i as %s", (amount, status) => {
    expect(find("2025-02", [row("2025-02-01", amount)], "food").status).toBe(status);
  });

  // Day 10 of 31: the pace allowance for a 3000 limit is about 967.
  it.each([
    [967, "within"],
    [968, "fast"],
    [3001, "over"],
  ] as const)("judges the current month by pace: %i is %s", (amount, status) => {
    expect(find("2025-03", [row("2025-03-01", amount)], "food").status).toBe(status);
  });

  it("does not apply a daily pace to fixed costs", () => {
    expect(find("2025-03", [row("2025-03-01", 8000, "Home")], "home").status).toBe("within");
  });

  it("does not fail a yearly line for one expensive month", () => {
    const rows = [
      row("2025-01-01", 100),
      row("2025-02-01", 100),
      row("2025-03-01", 2500, "Travel"),
    ];
    const travel = find("2025-03", rows, "travel");
    expect(travel.status).toBe("within");
    expect(travel.year).toMatchObject({
      spent: 2500,
      months: 3,
      allowanceToDate: 3000,
      yearAllowance: 12000,
      averagePerMonth: 833,
    });
  });

  it.each([
    [1001, "fast"],
    [12000, "fast"],
    [12001, "over"],
  ] as const)("judges a yearly line at %i as %s", (amount, status) => {
    expect(find("2025-01", [row("2025-01-05", amount, "Travel")], "travel").status).toBe(status);
  });

  it("starts a new allowance each calendar year", () => {
    const rows = [row("2024-12-01", 20000, "Travel"), row("2025-01-01", 500, "Travel")];
    expect(find("2025-01", rows, "travel").year).toMatchObject({ spent: 500, months: 1 });
  });

  it("leaves months without data out of verdicts and allowances", () => {
    const rows = [row("2025-01-01", 100), row("2025-03-01", 100)];
    const gap = view(rows, "2025-02");
    expect(gap.hasData).toBe(false);
    expect(gap.monthOverall.status).toBe("no-data");
    expect(gap.lines.every((item) => item.status === "no-data")).toBe(true);
    expect(view(rows).yearOverall.months).toBe(2);
    expect(gap.history[0].months.map((month) => month.hasData)).toEqual([true, false, true]);
  });

  it("totals monthly lines apart from yearly and fixed ones", () => {
    const result = view(
      [row("2025-02-01", 3500), row("2025-02-01", 700, "Travel"), row("2025-02-01", 9000, "Home")],
      "2025-02",
    );
    expect(result.monthOverall).toEqual({
      spent: 3500,
      limit: 5000,
      status: "within",
      overCount: 1,
      lineCount: 3,
    });
    expect(result.yearOverall).toMatchObject({ spent: 4200, allowanceToDate: 6000 });
  });

  it("lists history newest year first and ignores future months", () => {
    const rows = [row("2024-12-01", 1), row("2025-03-01", 1), row("2025-05-01", 999)];
    const { history } = view(rows);
    expect(history.map((year) => year.year)).toEqual(["2025", "2024"]);
    expect(history[0].months.map((month) => month.month)).toEqual([
      "2025-01",
      "2025-02",
      "2025-03",
    ]);
    expect(history[0].months[2].isCurrent).toBe(true);
    expect(history[0].totals.food.spent).toBe(1);
  });

  it("reports the newest expense and where the money went", () => {
    const rows = [row("2025-03-02", 100, "Food", "A"), row("2025-03-08", 300, "Food", "B")];
    const result = view(rows);
    expect(result.latestDate).toBe("2025-03-08");
    expect(result.lines[0].breakdown).toEqual([
      { name: "B", amount: 300, category: "Food", subCategory: "B" },
      { name: "A", amount: 100, category: "Food", subCategory: "A" },
    ]);
  });
});

describe("changeLimit", () => {
  const before = line("food", { limit: 3000 });

  it("keeps judging earlier months by the limit they had", () => {
    const after = changeLimit(before, 5000, "2025-01");
    expect(limitForMonth(after, "2024-12")).toBe(3000);
    expect(limitForMonth(after, "2025-01")).toBe(5000);
  });

  it("does not record a second change in the same month", () => {
    const after = changeLimit(changeLimit(before, 5000, "2025-03"), 6000, "2025-03");
    expect(limitForMonth(after, "2025-02")).toBe(3000);
    expect(limitForMonth(after, "2025-03")).toBe(6000);
  });

  it("keeps each limit for its own months", () => {
    const after = changeLimit(changeLimit(before, 5000, "2025-03"), 6000, "2025-05");
    expect(["2025-02", "2025-04", "2025-05"].map((month) => limitForMonth(after, month))).toEqual([
      3000, 5000, 6000,
    ]);
  });

  it("applies to every month without a start month", () => {
    const after = changeLimit(changeLimit(before, 5000, "2025-03"), 6000, null);
    expect(limitForMonth(after, "2025-01")).toBe(6000);
  });

  it("judges months and yearly allowances by the limits that applied", () => {
    const changed: BudgetConfig = {
      ...config,
      lines: config.lines.map((item) =>
        item.id === "travel" ? changeLimit(item, 2000, "2025-03") : item,
      ),
    };
    const rows = [row("2025-01-05", 1), row("2025-02-05", 1), row("2025-03-05", 1)];
    const result = buildBudgetView({
      rows,
      config: changed,
      month: "2025-03",
      today: "2025-03-10",
    });
    expect(result.lines.find(({ id }) => id === "travel")?.year.allowanceToDate).toBe(4000);
  });
});
