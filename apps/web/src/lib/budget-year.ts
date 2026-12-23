import { parseYearMonthKey } from "@mf-dashboard/date-utils";
import type { BudgetExpenseRow } from "@mf-dashboard/db/queries/budget";
import type { Route } from "next";
import {
  buildBudgetView,
  findBudgetLine,
  limitForMonth,
  type BudgetConfig,
  type BudgetLineView,
  type BudgetStatus,
} from "./budget";

export interface BudgetYearMonth {
  /** YYYY-MM */
  month: string;
  spent: number;
  limit: number;
  status: BudgetStatus;
}

export interface BudgetYearTransaction {
  id: number;
  date: string;
  category: string | null;
  description: string | null;
  amount: number;
  type: "expense";
  isTransfer: boolean;
  isExcludedFromCalculation: boolean;
  accountName: string | null;
}

export interface BudgetYearView {
  line: BudgetLineView;
  isCurrentYear: boolean;
  /** Always January to December. Months without data have the status "no-data". */
  months: BudgetYearMonth[];
  transactions: BudgetYearTransaction[];
  /** Years that can be shown, newest first. */
  years: string[];
}

export function budgetYearHref(basePath: string, lineId: string, year: string): Route {
  return `${basePath}/category/${encodeURIComponent(lineId)}/${year}/` as Route;
}

/** One budget line over a calendar year. Returns null for an unknown line or a year without data. */
export function buildBudgetYear({
  rows,
  config,
  lineId,
  year,
  today,
}: {
  rows: BudgetExpenseRow[];
  config: BudgetConfig;
  lineId: string;
  year: string;
  /** YYYY-MM-DD */
  today: string;
}): BudgetYearView | null {
  const configLine = config.lines.find(({ id }) => id === lineId);
  if (!configLine) return null;

  const currentMonth = today.slice(0, 7);
  const isCurrentYear = year === currentMonth.slice(0, 4);
  const view = buildBudgetView({
    rows,
    config,
    month: isCurrentYear ? currentMonth : `${year}-12`,
    today,
  });
  const history = view.history.find((item) => item.year === year);
  const line = view.lines.find(({ id }) => id === lineId);
  if (!history || !line) return null;

  const months = Array.from({ length: 12 }, (_, index): BudgetYearMonth => {
    const month = `${year}-${String(index + 1).padStart(2, "0")}`;
    const cell = history.months.find((item) => item.month === month)?.cells[lineId];
    return {
      month,
      spent: cell?.spent ?? 0,
      limit: limitForMonth(configLine, month),
      status: cell?.status ?? "no-data",
    };
  });

  const transactions = rows
    .filter(
      (row) =>
        row.month.startsWith(`${year}-`) &&
        row.month <= currentMonth &&
        findBudgetLine(row, config.lines).id === lineId,
    )
    .map((row): BudgetYearTransaction => {
      const isMonthTotal = row.id === undefined;
      return {
        // Transfers arrive as one sum a month, so the month makes a stable id.
        id:
          row.id ?? -(parseYearMonthKey(row.month).year * 100 + parseYearMonthKey(row.month).month),
        date: row.date,
        // A budget line often covers one part of a Money Forward category, so show that part.
        category: row.subCategory ?? row.category,
        description: isMonthTotal ? "Transfers this month" : row.description,
        amount: row.amount,
        type: "expense",
        isTransfer: false,
        isExcludedFromCalculation: false,
        accountName: row.accountName ?? null,
      };
    });

  return {
    line,
    isCurrentYear,
    months,
    transactions,
    years: view.history.map((item) => item.year),
  };
}
