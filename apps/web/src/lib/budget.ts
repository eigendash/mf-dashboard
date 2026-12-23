import { getDaysInMonth, parseIsoDateKey, parseYearMonthKey } from "@mf-dashboard/date-utils";
import type { BudgetExpenseRow } from "@mf-dashboard/db/queries/budget";

export type BudgetMode = "monthly" | "yearly";
export type BudgetGroup = "day-to-day" | "fixed";
/** "fast": inside the limit so far, but spending quicker than the calendar. */
export type BudgetStatus = "within" | "fast" | "over" | "no-data";

export const MAX_BUDGET_LIMIT = 100_000_000;

/** Every field that is present must match. A rule with a description beats one without. */
export interface BudgetRule {
  category?: string;
  subCategory?: string;
  /** Case-insensitive part of the transaction description. */
  description?: string;
}

export interface PreviousLimit {
  /** Last month the limit applied to, YYYY-MM. */
  until: string;
  limit: number;
}

export interface BudgetLine {
  id: string;
  label: string;
  /** Yen per month. A yearly line is allowed twelve times this over a calendar year. */
  limit: number;
  /** Limits that applied up to and including a month. Later months use `limit`. */
  previousLimits?: PreviousLimit[];
  mode: BudgetMode;
  group: BudgetGroup;
  rules: BudgetRule[];
  /** Takes every expense that no rule matches. Exactly one line has it. */
  catchAll?: boolean;
}

export interface BudgetConfig {
  version: 1;
  lines: BudgetLine[];
}

interface BudgetAmount {
  spent: number;
  limit: number;
  status: BudgetStatus;
}

interface BudgetYearProgress {
  spent: number;
  /** Months of the year, up to the shown one, that have any data. */
  months: number;
  allowanceToDate: number;
  yearAllowance: number;
  averagePerMonth: number;
  status: BudgetStatus;
}

export interface BudgetBreakdownItem {
  name: string;
  amount: number;
  category: string | null;
  subCategory: string | null;
}

export interface BudgetLineView extends BudgetAmount {
  id: string;
  label: string;
  mode: BudgetMode;
  group: BudgetGroup;
  year: BudgetYearProgress;
  /** Where this month's spending came from, largest first. */
  breakdown: BudgetBreakdownItem[];
}

interface BudgetHistoryMonth {
  month: string;
  hasData: boolean;
  isCurrent: boolean;
  /** Monthly day-to-day lines only. */
  overall: BudgetAmount;
  cells: Record<string, { spent: number; status: BudgetStatus }>;
}

export interface BudgetHistoryYear {
  year: string;
  months: BudgetHistoryMonth[];
  totals: Record<string, BudgetYearProgress>;
}

export interface BudgetView {
  month: string;
  hasData: boolean;
  isCurrent: boolean;
  day: number;
  daysInMonth: number;
  /** Date of the newest counted expense in the month. */
  latestDate: string | null;
  lines: BudgetLineView[];
  monthOverall: BudgetAmount & { overCount: number; lineCount: number };
  /** All day-to-day lines, monthly and yearly, over the calendar year so far. */
  yearOverall: BudgetYearProgress;
  history: BudgetHistoryYear[];
}

const normalise = (value: string) => value.normalize("NFKC").toUpperCase();

function ruleScore(rule: BudgetRule, row: BudgetExpenseRow): number {
  if (rule.category !== undefined && rule.category !== row.category) return 0;
  if (rule.subCategory !== undefined && rule.subCategory !== row.subCategory) return 0;
  if (
    rule.description !== undefined &&
    !normalise(row.description ?? "").includes(normalise(rule.description))
  ) {
    return 0;
  }
  return (
    (rule.description !== undefined ? 4 : 0) +
    (rule.subCategory !== undefined ? 2 : 0) +
    (rule.category !== undefined ? 1 : 0)
  );
}

/** The most specific matching rule wins; ties go to the line listed first. */
export function findBudgetLine(row: BudgetExpenseRow, lines: BudgetLine[]): BudgetLine {
  let best: BudgetLine | undefined;
  let bestScore = 0;
  for (const line of lines) {
    for (const rule of line.rules) {
      const score = ruleScore(rule, row);
      if (score > bestScore) {
        best = line;
        bestScore = score;
      }
    }
  }
  const line = best ?? lines.find((candidate) => candidate.catchAll);
  if (!line) throw new Error("Budget configuration needs a catch-all line");
  return line;
}

/** The limit that applied in a month: the earliest previous limit that still covers it. */
export function limitForMonth(line: BudgetLine, month: string): number {
  let match: PreviousLimit | undefined;
  for (const entry of line.previousLimits ?? []) {
    if (entry.until >= month && (!match || entry.until < match.until)) match = entry;
  }
  return match?.limit ?? line.limit;
}

/**
 * Sets a new limit. With `from`, months before it keep being judged by the limit they had;
 * without it the new limit applies to every month.
 */
export function changeLimit(line: BudgetLine, limit: number, from: string | null): BudgetLine {
  const { previousLimits = [], ...rest } = line;
  if (from === null) return { ...rest, limit };
  if (limit === line.limit) return line;
  const { year, month } = parseYearMonthKey(from);
  const until = month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, "0")}`;
  // A second change in the same month must not overwrite what earlier months were judged by.
  const kept = previousLimits.some((entry) => entry.until >= until)
    ? previousLimits
    : [...previousLimits, { until, limit: line.limit }];
  return { ...rest, limit, previousLimits: kept };
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

/** `fraction` is how much of the month has passed; 1 for a finished month. */
function monthStatus(spent: number, limit: number, fraction: number): BudgetStatus {
  if (spent > limit) return "over";
  return spent > limit * fraction ? "fast" : "within";
}

function yearProgress(
  spent: number,
  allowanceToDate: number,
  yearAllowance: number,
  months: number,
): BudgetYearProgress {
  let status: BudgetStatus = "within";
  if (months === 0) status = "no-data";
  else if (spent > yearAllowance) status = "over";
  else if (spent > allowanceToDate) status = "fast";
  return {
    spent,
    months,
    allowanceToDate,
    yearAllowance,
    averagePerMonth: months === 0 ? 0 : Math.round(spent / months),
    status,
  };
}

interface MonthData {
  byLine: Map<string, number>;
  breakdown: Map<string, Map<string, BudgetBreakdownItem>>;
  latestDate: string;
}

function groupByMonth(rows: BudgetExpenseRow[], lines: BudgetLine[]): Map<string, MonthData> {
  const months = new Map<string, MonthData>();
  for (const row of rows) {
    const line = findBudgetLine(row, lines);
    const data = months.get(row.month) ?? {
      byLine: new Map(),
      breakdown: new Map(),
      latestDate: row.date,
    };
    months.set(row.month, data);
    data.byLine.set(line.id, (data.byLine.get(line.id) ?? 0) + row.amount);
    const names = data.breakdown.get(line.id) ?? new Map<string, BudgetBreakdownItem>();
    data.breakdown.set(line.id, names);
    const { category, subCategory } = row;
    const key = JSON.stringify([category, subCategory]);
    const amount = (names.get(key)?.amount ?? 0) + row.amount;
    names.set(key, { name: subCategory ?? category ?? "振替", amount, category, subCategory });
    if (row.date > data.latestDate) data.latestDate = row.date;
  }
  return months;
}

function monthRange(first: string, last: string): string[] {
  const start = parseYearMonthKey(first);
  const end = parseYearMonthKey(last);
  const count = (end.year - start.year) * 12 + end.month - start.month;
  return Array.from({ length: count + 1 }, (_, index) => {
    const month = start.month - 1 + index;
    return `${start.year + Math.floor(month / 12)}-${String((month % 12) + 1).padStart(2, "0")}`;
  });
}

export function buildBudgetView({
  rows,
  config,
  month,
  today,
}: {
  rows: BudgetExpenseRow[];
  config: BudgetConfig;
  /** The month to show, YYYY-MM. */
  month: string;
  /** YYYY-MM-DD */
  today: string;
}): BudgetView {
  const { lines } = config;
  const currentMonth = today.slice(0, 7);
  const months = groupByMonth(
    rows.filter((row) => row.month <= currentMonth),
    lines,
  );
  const elapsed = parseIsoDateKey(today).day;
  const { year, month: monthNumber } = parseYearMonthKey(month);
  const isCurrent = month === currentMonth;
  const daysInMonth = getDaysInMonth(year, monthNumber);
  const day = isCurrent ? elapsed : daysInMonth;
  const fraction = day / daysInMonth;

  const spentIn = (key: string, id: string) => months.get(key)?.byLine.get(id) ?? 0;
  const monthly = lines.filter((line) => line.group === "day-to-day" && line.mode === "monthly");
  const dayToDay = lines.filter((line) => line.group === "day-to-day");
  const limitsIn = (key: string, group: BudgetLine[]) =>
    sum(group.map((line) => limitForMonth(line, key)));

  /** Months with data from January of the year up to and including `until`. */
  const yearMonths = (until: string) =>
    [...months.keys()].filter((key) => key.startsWith(until.slice(0, 4)) && key <= until);
  const progress = (until: string, group: BudgetLine[]) => {
    const counted = yearMonths(until);
    const spent = sum(counted.flatMap((key) => group.map((line) => spentIn(key, line.id))));
    const yearKeys = monthRange(`${until.slice(0, 4)}-01`, `${until.slice(0, 4)}-12`);
    return yearProgress(
      spent,
      sum(counted.map((key) => limitsIn(key, group))),
      sum(yearKeys.map((key) => limitsIn(key, group))),
      counted.length,
    );
  };

  const hasData = months.has(month);
  const lineViews = lines.map((line): BudgetLineView => {
    const limit = limitForMonth(line, month);
    const spent = spentIn(month, line.id);
    // Pace only means something for spending that builds up through the month.
    const pace = line.group === "day-to-day" ? fraction : 1;
    let status: BudgetStatus = "no-data";
    if (hasData) {
      status =
        line.mode === "monthly" ? monthStatus(spent, limit, pace) : progress(month, [line]).status;
    }
    return {
      id: line.id,
      label: line.label,
      mode: line.mode,
      group: line.group,
      limit,
      spent,
      status,
      year: progress(month, [line]),
      breakdown: [...(months.get(month)?.breakdown.get(line.id)?.values() ?? [])].sort(
        (a, b) => b.amount - a.amount,
      ),
    };
  });

  const overallFor = (key: string, part: number): BudgetAmount => {
    const spent = sum(monthly.map((line) => spentIn(key, line.id)));
    const monthlyLimit = limitsIn(key, monthly);
    return {
      spent,
      limit: monthlyLimit,
      status: months.has(key) ? monthStatus(spent, monthlyLimit, part) : "no-data",
    };
  };

  const monthViews = lineViews.filter(
    (line) => line.group === "day-to-day" && line.mode === "monthly",
  );

  const firstMonth = [...months.keys()].sort()[0];
  const allMonths = firstMonth ? monthRange(firstMonth, currentMonth) : [];
  const years = [...new Set(allMonths.map((key) => key.slice(0, 4)))].reverse();

  const history = years.map((historyYear): BudgetHistoryYear => {
    const yearKeys = allMonths.filter((key) => key.startsWith(historyYear));
    const last = yearKeys[yearKeys.length - 1];
    return {
      year: historyYear,
      months: yearKeys.map((key) => {
        const current = key === currentMonth;
        const parts = parseYearMonthKey(key);
        const part = current ? elapsed / getDaysInMonth(parts.year, parts.month) : 1;
        return {
          month: key,
          hasData: months.has(key),
          isCurrent: current,
          overall: overallFor(key, part),
          cells: Object.fromEntries(
            lines.map((line) => {
              const spent = spentIn(key, line.id);
              let status: BudgetStatus = "no-data";
              if (months.has(key)) {
                status =
                  line.mode === "monthly"
                    ? monthStatus(
                        spent,
                        limitForMonth(line, key),
                        line.group === "day-to-day" ? part : 1,
                      )
                    : progress(key, [line]).status;
              }
              return [line.id, { spent, status }];
            }),
          ),
        };
      }),
      totals: Object.fromEntries(lines.map((line) => [line.id, progress(last, [line])])),
    };
  });

  return {
    month,
    hasData,
    isCurrent,
    day,
    daysInMonth,
    latestDate: months.get(month)?.latestDate ?? null,
    lines: lineViews,
    monthOverall: {
      ...overallFor(month, fraction),
      overCount: monthViews.filter((line) => line.status === "over").length,
      lineCount: monthViews.length,
    },
    yearOverall: progress(month, dayToDay),
    history,
  };
}
