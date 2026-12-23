import { readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { getDbPath } from "@mf-dashboard/db/db-path";
import {
  MAX_BUDGET_LIMIT,
  type BudgetConfig,
  type BudgetLine,
  type BudgetMode,
  type BudgetRule,
  type PreviousLimit,
} from "./budget";

function line(
  id: string,
  label: string,
  limit: number,
  mode: BudgetMode,
  rules: BudgetRule[],
): BudgetLine {
  return { id, label, limit, mode, group: "day-to-day", rules };
}

/**
 * Example limits, used until data/budgets.json exists. Real limits and finer category rules belong
 * in that file, which is not committed.
 */
export const EXAMPLE_BUDGET: BudgetConfig = {
  version: 1,
  lines: [
    line("groceries", "Groceries", 30000, "monthly", [
      { category: "食費" },
      { category: "日用品" },
    ]),
    line("eating-out", "Eating out", 20000, "monthly", [
      { category: "食費", subCategory: "外食" },
      { category: "食費", subCategory: "カフェ" },
      { category: "食費", subCategory: "朝ご飯" },
      { category: "食費", subCategory: "昼ご飯" },
      { category: "食費", subCategory: "夜ご飯" },
    ]),
    line("entertainment", "Entertainment", 20000, "yearly", [
      { category: "交際費" },
      { category: "趣味・娯楽" },
    ]),
    line("travel", "Travel", 30000, "yearly", [
      { category: "趣味・娯楽", subCategory: "旅行" },
      { category: "交通費", subCategory: "飛行機" },
    ]),
    line("shopping", "Shopping", 20000, "monthly", [{ category: "衣服・美容" }]),
    line("phone", "Phone & subscriptions", 10000, "monthly", [{ category: "通信費" }]),
    line("transport", "Transport", 10000, "monthly", [{ category: "交通費" }]),
    line("health", "Health & insurance", 10000, "monthly", [
      { category: "健康・医療" },
      { category: "保険" },
    ]),
    { ...line("other", "Everything else", 20000, "monthly", []), catchAll: true },
    {
      ...line("housing", "Rent & utilities", 100000, "monthly", [
        { category: "住宅" },
        { category: "水道・光熱費" },
      ]),
      group: "fixed",
    },
    { ...line("taxes", "Taxes", 30000, "yearly", [{ category: "税・社会保障" }]), group: "fixed" },
  ],
};

export function isBudgetLimit(value: unknown): value is number {
  return (
    Number.isSafeInteger(value) && (value as number) >= 0 && (value as number) <= MAX_BUDGET_LIMIT
  );
}

export function isBudgetMode(value: unknown): value is BudgetMode {
  return value === "monthly" || value === "yearly";
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isText = (value: unknown): value is string => typeof value === "string" && value.length > 0;

function isRule(value: unknown): value is BudgetRule {
  if (!isObject(value)) return false;
  const fields = [value.category, value.subCategory, value.description];
  return fields.some(isText) && fields.every((field) => field === undefined || isText(field));
}

function isPreviousLimit(value: unknown): value is PreviousLimit {
  return (
    isObject(value) &&
    typeof value.until === "string" &&
    /^\d{4}-(0[1-9]|1[0-2])$/.test(value.until) &&
    isBudgetLimit(value.limit)
  );
}

function isLine(value: unknown): value is BudgetLine {
  return (
    isObject(value) &&
    isText(value.id) &&
    isText(value.label) &&
    isBudgetLimit(value.limit) &&
    (value.previousLimits === undefined ||
      (Array.isArray(value.previousLimits) && value.previousLimits.every(isPreviousLimit))) &&
    isBudgetMode(value.mode) &&
    (value.group === "day-to-day" || value.group === "fixed") &&
    Array.isArray(value.rules) &&
    value.rules.every(isRule) &&
    (value.catchAll === undefined || typeof value.catchAll === "boolean")
  );
}

export function parseBudgetConfig(value: unknown): BudgetConfig | null {
  if (!isObject(value) || value.version !== 1 || !Array.isArray(value.lines)) return null;
  const { lines } = value;
  if (!lines.every(isLine)) return null;
  if (new Set(lines.map((item) => item.id)).size !== lines.length) return null;
  const catchAll = lines.filter((item) => item.catchAll);
  if (catchAll.length !== 1 || catchAll[0].group !== "day-to-day") return null;
  return { version: 1, lines };
}

function getBudgetPath(): string {
  return process.env.BUDGETS_PATH || join(dirname(getDbPath()), "budgets.json");
}

export type LoadedBudget =
  | { source: "file" | "example"; config: BudgetConfig }
  | { source: "invalid"; config: null };

export async function loadBudget(path: string = getBudgetPath()): Promise<LoadedBudget> {
  let text: string;
  try {
    text = await readFile(path, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return { source: "example", config: EXAMPLE_BUDGET };
  }

  try {
    const config = parseBudgetConfig(JSON.parse(text));
    if (config) return { source: "file", config };
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
  }
  return { source: "invalid", config: null };
}

/** Writes next to the target and renames, so a reader never sees half a file. */
export async function saveBudget(config: BudgetConfig, path: string = getBudgetPath()) {
  const temporary = `${path}.${process.pid}.${Date.now()}.tmp`;
  try {
    await writeFile(temporary, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 });
    await rename(temporary, path);
  } finally {
    await rm(temporary, { force: true });
  }
}
