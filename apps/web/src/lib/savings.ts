import {
  formatIsoDateKey,
  getDaysInMonth,
  parseYearMonthKey,
  shiftYearMonthKey,
} from "@mf-dashboard/date-utils";
import { countWorkdays } from "./japanese-holidays";

export const MAX_SAVINGS_AMOUNT = 1_000_000_000;
/** Income is predicted for this month and this many months after it. */
const MONTHS_AHEAD = 2;
/** How far an entry may be from the expected amount when there is no bank text to go by. */
const AMOUNT_TOLERANCE = 0.25;

export type AmountRule =
  | { type: "fixed"; amount: number }
  | { type: "units"; units: number; rate: number }
  /** Hours on every working day of the month before, paid this month. */
  | { type: "workdays"; hours: number; rate: number };

interface ExpectedItem {
  id: string;
  name: string;
  /** Day of the month the money usually moves. */
  day: number;
  amount: AmountRule;
  /** Amounts for single months, used instead of the rule. */
  months?: Record<string, number>;
  from?: string;
  until?: string;
  /** Text in the bank entry or its category. Commas separate alternatives. */
  match?: string;
}

export interface IncomeRule extends ExpectedItem {
  /** Percent of the amount added as consumption tax. */
  taxAdded?: number;
  /** Percent of the amount withheld by the payer. */
  taxWithheld?: number;
}

export type BillKind = "bill" | "card" | "allowance";

export interface Bill extends ExpectedItem {
  kind: BillKind;
}

export type GoalKind = "savings" | "purpose" | "nisa-tsumitate" | "nisa-growth";

export const NISA_LIMITS = { "nisa-tsumitate": 1_200_000, "nisa-growth": 2_400_000 } as const;

export interface Goal {
  id: string;
  name: string;
  kind: GoalKind;
  /** For NISA, the target of each calendar year. */
  target?: number;
  /** The day the money is needed. NISA uses the end of the year. */
  date?: string;
  /** Monthly amount for a goal without a date. */
  monthly?: number;
  /** First month to put money in. */
  from?: string;
  /** Already saved before using this page. For NISA, already contributed in openingYear. */
  opening?: number;
  openingYear?: number;
  paused?: boolean;
  archived?: boolean;
}

export interface Assignment {
  amount: number;
  /** NISA only: the contribution was made. */
  done?: boolean;
}

export interface Withdrawal {
  id: string;
  goalId: string;
  date: string;
  amount: number;
  note?: string;
}

export interface BalanceRule {
  /** Balance to show in the bank until a date. */
  keep?: number;
  until?: string;
  /** Balance never to go below. */
  floor?: number;
}

export interface SavingsConfig {
  version: 1;
  /** Goes up with every save, so an old page cannot overwrite newer changes. */
  revision: number;
  income: IncomeRule[];
  bills: Bill[];
  balance: BalanceRule;
  goals: Goal[];
  /** Month, then goal id. */
  assignments: Record<string, Record<string, Assignment>>;
  withdrawals: Withdrawal[];
}

export const isNisa = (kind: GoalKind): kind is keyof typeof NISA_LIMITS => kind in NISA_LIMITS;

type Direction = "in" | "out";

export interface Movement {
  id: string;
  date: string;
  amount: number;
  direction: Direction;
  label: string;
  category: string | null;
  subCategory: string | null;
  isCard: boolean;
}

export function getExpectedAmount(item: IncomeRule | Bill, month: string): number {
  if ((item.from && month < item.from) || (item.until && month > item.until)) return 0;
  const override = item.months?.[month];
  if (override !== undefined) return override;

  const { amount } = item;
  let base: number;
  if (amount.type === "fixed") base = amount.amount;
  else if (amount.type === "units") base = amount.units * amount.rate;
  else base = countWorkdays(shiftYearMonthKey(month, -1)) * amount.hours * amount.rate;

  const { taxAdded = 0, taxWithheld = 0 } = item as IncomeRule;
  return Math.round(base + (base * taxAdded) / 100 - (base * taxWithheld) / 100);
}

export function dateInMonth(monthKey: string, day: number): string {
  const { year, month } = parseYearMonthKey(monthKey);
  return formatIsoDateKey({ year, month, day: Math.min(day, getDaysInMonth(year, month)) });
}

const normalize = (value: string) => value.normalize("NFKC").toUpperCase().replace(/\s+/gu, " ");

function hasText(movement: Movement, match: string): boolean {
  const text = [movement.label, movement.category, movement.subCategory].filter(Boolean).join(" ");
  return match
    .split(",")
    .map((part) => normalize(part.trim()))
    .some((part) => part !== "" && normalize(text).includes(part));
}

/** Pairs each expected item with at most one entry, the closest amounts first. */
function claim(
  items: readonly { item: ExpectedItem; amount: number }[],
  movements: readonly Movement[],
): Map<string, Movement> {
  const claimed = new Map<string, Movement>();
  const used = new Set<string>();
  const pairs = items.flatMap(({ item, amount }) =>
    movements.flatMap((movement) => {
      const difference = Math.abs(movement.amount - amount);
      const fits = item.match
        ? hasText(movement, item.match)
        : amount > 0 && difference <= amount * AMOUNT_TOLERANCE;
      return fits ? [{ item, movement, difference }] : [];
    }),
  );
  // Bank text is the better evidence, so items without it only get what is left.
  pairs.sort(
    (a, b) => Number(!a.item.match) - Number(!b.item.match) || a.difference - b.difference,
  );
  for (const { item, movement } of pairs) {
    if (claimed.has(item.id) || used.has(movement.id)) continue;
    claimed.set(item.id, movement);
    used.add(movement.id);
  }
  return claimed;
}

export interface MonthEntry {
  id: string;
  name: string;
  date: string;
  amount: number;
  status: "actual" | "expected";
  isCard: boolean;
  /** Found in past months rather than set by the owner. */
  isDetected?: boolean;
}

export interface MonthPlan {
  month: string;
  /** Too far ahead to predict income. */
  isBeyondForecast: boolean;
  income: MonthEntry[];
  outgoing: MonthEntry[];
  incomeTotal: number;
  outgoingTotal: number;
  left: number;
  /** No income is still to come, so assignments count as saved. */
  isConfirmed: boolean;
}

const total = (items: readonly { amount: number }[]) =>
  items.reduce((sum, { amount }) => sum + amount, 0);

interface SideInput {
  items: readonly (IncomeRule | Bill)[];
  movements: readonly Movement[];
  detected: readonly Movement[];
  month: string;
  today: string;
  includeExpected: boolean;
}

function planSide({ items, movements, detected, month, today, includeExpected }: SideInput) {
  const isAllowance = (item: IncomeRule | Bill) => "kind" in item && item.kind === "allowance";
  const active = items
    .map((item) => ({ item, amount: getExpectedAmount(item, month) }))
    .filter(({ item, amount }) => amount > 0 && !isAllowance(item));
  const claimed = claim(active, movements);
  const nameOf = new Map([...claimed].map(([id, movement]) => [movement.id, id]));
  const names = new Map(items.map(({ id, name }) => [id, name]));
  const entries: MonthEntry[] = movements.map((movement) => {
    const itemId = nameOf.get(movement.id);
    return {
      id: `actual-${movement.id}`,
      name: (itemId && names.get(itemId)) || movement.label,
      date: movement.date,
      amount: movement.amount,
      status: "actual",
      isCard: movement.isCard,
    };
  });
  if (!includeExpected) return entries;

  // A payment that is still due does not go away because its usual day has passed.
  const due = (date: string) => (date < today ? today : date);
  for (const { item, amount } of active) {
    if (claimed.has(item.id)) continue;
    entries.push({
      id: `expected-${item.id}`,
      name: item.name,
      date: due(dateInMonth(month, item.day)),
      amount,
      status: "expected",
      isCard: "kind" in item && item.kind === "card",
    });
  }

  const ownText = items.flatMap(({ match }) => (match ? [match] : []));
  const unknown = detected.filter((entry) => !ownText.some((match) => hasText(entry, match)));
  const twins = new Set(
    [
      ...claim(
        active.filter(({ item }) => !item.match),
        unknown,
      ).values(),
    ].map(({ id }) => id),
  );
  const extra = unknown.filter(({ id }) => !twins.has(id));
  for (const entry of extra) {
    entries.push({
      id: `detected-${entry.id}`,
      name: entry.label,
      date: due(entry.date),
      amount: entry.amount,
      status: "expected",
      isCard: entry.isCard,
      isDetected: true,
    });
  }

  // An allowance is what is left of it after everything no other bill accounts for.
  let unplanned = total(movements.filter(({ id }) => !nameOf.has(id))) + total(extra);
  for (const item of items.filter(isAllowance)) {
    const amount = getExpectedAmount(item, month);
    const used = Math.min(amount, unplanned);
    unplanned -= used;
    if (amount - used <= 0) continue;
    entries.push({
      id: `expected-${item.id}`,
      name: used > 0 ? `${item.name} (rest)` : item.name,
      date: due(dateInMonth(month, item.day)),
      amount: amount - used,
      status: "expected",
      isCard: false,
    });
  }
  return entries;
}

export function getLastForecastMonth(today: string): string {
  return shiftYearMonthKey(today.slice(0, 7), MONTHS_AHEAD);
}

interface MonthPlanInput {
  config: Pick<SavingsConfig, "income" | "bills">;
  movements: readonly Movement[];
  /** Recurring payments found in past months. */
  detected?: readonly Movement[];
  month: string;
  today: string;
}

export function buildMonthPlan({
  config,
  movements,
  detected = [],
  month,
  today,
}: MonthPlanInput): MonthPlan {
  const currentMonth = today.slice(0, 7);
  const isBeyondForecast = month > getLastForecastMonth(today);
  const inMonth = (direction: Direction) => (item: Movement) =>
    item.direction === direction && item.date.startsWith(month);
  const side = (direction: Direction, items: readonly (IncomeRule | Bill)[]) =>
    planSide({
      items,
      movements: movements.filter(inMonth(direction)),
      // The owner's list of income is complete. An old salary must not be predicted next to it.
      detected:
        isBeyondForecast || (direction === "in" && config.income.length > 0)
          ? []
          : detected.filter(inMonth(direction)),
      month,
      today,
      includeExpected: month >= currentMonth,
    }).sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));

  const income = side("in", isBeyondForecast ? [] : config.income);
  const outgoing = side(
    "out",
    isBeyondForecast ? config.bills.filter(({ kind }) => kind === "card") : config.bills,
  );
  const incomeTotal = total(income);
  const outgoingTotal = total(outgoing);
  return {
    month,
    isBeyondForecast,
    income,
    outgoing,
    incomeTotal,
    outgoingTotal,
    left: incomeTotal - outgoingTotal,
    isConfirmed:
      month < currentMonth ||
      (month === currentMonth && income.every(({ status }) => status === "actual")),
  };
}

/** Months with a set amount for a card, after the given month. */
export function getUpcomingCardPayments(
  bills: readonly Bill[],
  afterMonth: string,
): { month: string; amount: number }[] {
  const cards = bills.filter(({ kind }) => kind === "card");
  const months = new Set(
    cards.flatMap(({ months: set = {} }) => Object.keys(set)).filter((month) => month > afterMonth),
  );
  return [...months]
    .sort()
    .map((month) => ({
      month,
      amount: cards.reduce((sum, card) => sum + getExpectedAmount(card, month), 0),
    }))
    .filter(({ amount }) => amount > 0);
}

export interface BalanceMonth {
  month: string;
  end: number;
  /** The first day the balance is under what should be kept. */
  breach?: { date: string; balance: number; required: number };
}

function getRequiredBalance({ keep, until, floor }: BalanceRule, date: string): number {
  return Math.max(floor ?? 0, keep && (!until || date <= until) ? keep : 0);
}

/** The bank balance from today to the end of each forecast month. */
export function projectBalance({
  config,
  plans,
  balance,
  today,
}: {
  config: SavingsConfig;
  plans: readonly MonthPlan[];
  balance: number;
  today: string;
}): BalanceMonth[] {
  const nisaGoals = new Set(config.goals.filter(({ kind }) => isNisa(kind)).map(({ id }) => id));
  let running = balance;
  return plans.map((plan) => {
    const start = plan.month === today.slice(0, 7) ? today : `${plan.month}-01`;
    const monthEnd = dateInMonth(plan.month, 31);
    const events = [
      ...plan.income
        .filter(({ status }) => status === "expected")
        .map(({ date, amount }) => ({ date, amount })),
      ...plan.outgoing
        .filter(({ status }) => status === "expected")
        .map(({ date, amount }) => ({ date, amount: -amount })),
      ...Object.entries(config.assignments[plan.month] ?? {})
        .filter(([goalId, { done }]) => nisaGoals.has(goalId) && !done)
        .map(([, { amount }]) => ({ date: monthEnd, amount: -amount })),
      ...config.withdrawals
        .filter(({ date }) => date > today && date.startsWith(plan.month))
        .map(({ date, amount }) => ({ date, amount: -amount })),
    ].sort((a, b) => a.date.localeCompare(b.date) || a.amount - b.amount);

    const result: BalanceMonth = { month: plan.month, end: running };
    const check = (date: string) => {
      const required = getRequiredBalance(config.balance, date);
      if (!result.breach && running < required) {
        result.breach = { date, balance: running, required };
      }
    };
    check(start);
    for (const { date, amount } of events) {
      running += amount;
      check(date);
    }
    result.end = running;
    return result;
  });
}

export type GoalStatus =
  | "reached"
  | "on-track"
  | "behind"
  | "late"
  | "not-started"
  | "paused"
  | "no-target";

export interface GoalView extends Goal {
  /** Set aside for good: opening amount and confirmed months. For NISA, contributed this year. */
  saved: number;
  /** Assigned up to the shown month but not confirmed yet. */
  planned: number;
  spent: number;
  /** Saved and not spent. */
  available: number;
  assigned: number;
  done: boolean;
  /** What this month needs to stay on time, or null when there is nothing to go by. */
  needed: number | null;
  status: GoalStatus;
}

const monthIndex = (key: string) => {
  const { year, month } = parseYearMonthKey(key);
  return year * 12 + month;
};

const roundUp = (value: number) => Math.ceil(value / 100) * 100;

function getMonthsLeft(goal: Goal, month: string): number | null {
  const first = monthIndex(month);
  if (isNisa(goal.kind)) return monthIndex(`${month.slice(0, 4)}-12`) - first + 1;
  if (!goal.date) return null;
  // The money has to be there before the month it is needed in, unless that is this month.
  return Math.max(monthIndex(goal.date.slice(0, 7)) - first, 1);
}

function getGoalTarget(goal: Goal): number | undefined {
  if (!isNisa(goal.kind)) return goal.target;
  return Math.min(goal.target ?? NISA_LIMITS[goal.kind], NISA_LIMITS[goal.kind]);
}

export function buildGoalViews({
  config,
  month,
  today,
  isMonthConfirmed,
}: {
  config: SavingsConfig;
  month: string;
  today: string;
  isMonthConfirmed: (month: string) => boolean;
}): GoalView[] {
  const year = month.slice(0, 4);
  return config.goals.map((goal) => {
    const nisa = isNisa(goal.kind);
    const opening = nisa && String(goal.openingYear) !== year ? 0 : (goal.opening ?? 0);
    let saved = opening;
    let planned = 0;
    let before = opening;
    for (const [assignedMonth, goals] of Object.entries(config.assignments)) {
      const assignment = goals[goal.id];
      if (!assignment || assignedMonth > month) continue;
      if (nisa && !assignedMonth.startsWith(year)) continue;
      if (nisa ? assignment.done : isMonthConfirmed(assignedMonth)) saved += assignment.amount;
      else planned += assignment.amount;
      if (assignedMonth < month) before += assignment.amount;
    }
    const spent = total(
      config.withdrawals.filter(({ goalId, date }) => goalId === goal.id && date <= today),
    );
    // Taking money out of general savings undoes progress. Paying for the trip does not.
    if (goal.kind === "savings") {
      saved -= spent;
      before -= spent;
    }
    const available = goal.kind === "savings" || nisa ? saved : saved - spent;

    const assignment = config.assignments[month]?.[goal.id];
    const assigned = assignment?.amount ?? 0;
    const target = getGoalTarget(goal);
    const monthsLeft = getMonthsLeft(goal, month);
    const isWaiting = goal.from !== undefined && month < goal.from;

    let needed: number | null = null;
    if (target !== undefined && before >= target) needed = 0;
    else if (isWaiting || goal.paused) needed = 0;
    else if (target !== undefined && monthsLeft !== null) {
      needed = Math.min(roundUp((target - before) / monthsLeft), target - before);
    } else if (goal.monthly !== undefined) {
      needed = target === undefined ? goal.monthly : Math.min(goal.monthly, target - before);
    }

    let status: GoalStatus;
    if (target !== undefined && before + assigned >= target) status = "reached";
    else if (goal.paused) status = "paused";
    else if (isWaiting) status = "not-started";
    else if (!nisa && goal.date && goal.date.slice(0, 7) < month) status = "late";
    else if (needed === null) status = "no-target";
    else status = assigned >= needed ? "on-track" : "behind";

    return {
      ...goal,
      target,
      saved,
      planned,
      spent,
      available,
      assigned,
      done: assignment?.done === true,
      needed,
      status,
    };
  });
}

/** Gives each goal what it needs, in order, until the money runs out. */
export function suggestAssignments(
  goals: readonly Pick<GoalView, "id" | "needed" | "paused" | "archived">[],
  left: number,
): Record<string, number> {
  let remaining = Math.max(left, 0);
  const amounts: Record<string, number> = {};
  for (const { id, needed, paused, archived } of goals) {
    if (paused || archived) continue;
    amounts[id] = Math.min(needed ?? 0, remaining);
    remaining -= amounts[id];
  }
  return amounts;
}
