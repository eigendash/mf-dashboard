import { describe, expect, it } from "vitest";
import {
  buildGoalViews,
  buildMonthPlan,
  getExpectedAmount,
  getUpcomingCardPayments,
  projectBalance,
  suggestAssignments,
  type Bill,
  type Goal,
  type IncomeRule,
  type Movement,
  type SavingsConfig,
} from "./savings";
import { getBankMovements, type SavingsTransaction } from "./savings-movements";

const TODAY = "2026-12-23";

const accounts = [
  { id: 1, categoryName: "銀行" },
  { id: 2, categoryName: "銀行" },
  { id: 3, categoryName: "カード" },
  { id: 4, categoryName: "証券" },
];

const transaction = (values: Partial<SavingsTransaction>): SavingsTransaction => ({
  id: 1,
  accountId: 1,
  accountName: "Bank A",
  transferTargetAccountId: null,
  date: "2026-12-10",
  amount: 1000,
  type: "expense",
  description: "Entry",
  category: "住宅",
  subCategory: null,
  isTransfer: false,
  isExcludedFromCalculation: false,
  ...values,
});

const transfer = (values: Partial<SavingsTransaction>) =>
  transaction({
    type: "transfer",
    isTransfer: true,
    isExcludedFromCalculation: true,
    category: null,
    ...values,
  });

const movement = (values: Partial<Movement>): Movement => ({
  id: "m1",
  date: "2026-12-10",
  amount: 1000,
  direction: "out",
  label: "Entry",
  category: null,
  subCategory: null,
  isCard: false,
  ...values,
});

const income = (values: Partial<IncomeRule>): IncomeRule => ({
  id: "pay",
  name: "Pay",
  day: 25,
  amount: { type: "fixed", amount: 100000 },
  ...values,
});

const bill = (values: Partial<Bill>): Bill => ({
  id: "rent",
  name: "Rent",
  day: 27,
  kind: "bill",
  amount: { type: "fixed", amount: 80000 },
  ...values,
});

const config = (values: Partial<SavingsConfig> = {}): SavingsConfig => ({
  version: 1,
  revision: 0,
  income: [],
  bills: [],
  balance: {},
  goals: [],
  assignments: {},
  withdrawals: [],
  ...values,
});

const plan = (
  values: Partial<SavingsConfig>,
  movements: Movement[] = [],
  month = "2026-12",
  detected: Movement[] = [],
) => buildMonthPlan({ config: config(values), movements, detected, month, today: TODAY });

describe("getBankMovements", () => {
  it("counts a transfer-only card payment once, and not the purchase", () => {
    const payment = transfer({ id: 1, accountId: 3, transferTargetAccountId: 1, amount: 5000 });
    const result = getBankMovements(
      [payment, { ...payment, id: 2 }, transaction({ id: 3, accountId: 3, amount: 5000 })],
      accounts,
    );
    expect(result).toMatchObject([{ amount: 5000, direction: "out", isCard: true }]);
  });

  it("takes the normal entry when a transfer mirrors it", () => {
    const result = getBankMovements(
      [
        transfer({ id: 1, accountId: 3, transferTargetAccountId: 1, amount: 5000 }),
        transaction({ id: 2, amount: 5000, description: "Card bill" }),
      ],
      accounts,
    );
    expect(result).toMatchObject([{ id: "2", label: "Card bill" }]);
  });

  it("does not lose a transfer whose mirror is not counted", () => {
    const result = getBankMovements(
      [
        transfer({ id: 1, accountId: 3, transferTargetAccountId: 1, amount: 5000 }),
        transaction({
          id: 2,
          amount: 5000,
          category: "その他",
          isExcludedFromCalculation: true,
        }),
      ],
      accounts,
    );
    expect(result).toMatchObject([{ id: "1", amount: 5000 }]);
  });

  it("ignores moves between own banks and to a broker", () => {
    expect(
      getBankMovements(
        [
          transfer({ id: 1, accountId: 2, transferTargetAccountId: 1 }),
          transfer({ id: 2, accountId: 4, transferTargetAccountId: 1 }),
        ],
        accounts,
      ),
    ).toEqual([]);
  });

  it("counts a bill for a card that is not linked, but not other excluded entries", () => {
    const excluded = { isExcludedFromCalculation: true };
    expect(
      getBankMovements(
        [
          transaction({ id: 1, category: "現金・カード", ...excluded }),
          transaction({ id: 2, category: "その他", ...excluded }),
          transaction({ id: 3, type: "income", category: "未分類", ...excluded }),
        ],
        accounts,
      ).map(({ id }) => id),
    ).toEqual(["1"]);
  });
});

describe("getExpectedAmount", () => {
  it("pays the working days of the month before", () => {
    const rule = income({ amount: { type: "workdays", hours: 8, rate: 1000 } });
    expect(getExpectedAmount(rule, "2027-02")).toBe(19 * 8 * 1000);
  });

  it("uses the amount set for one month instead", () => {
    const rule = income({ months: { "2027-01": 0, "2027-02": 5 } });
    expect(getExpectedAmount(rule, "2027-01")).toBe(0);
    expect(getExpectedAmount(rule, "2027-02")).toBe(5);
    expect(getExpectedAmount(rule, "2027-03")).toBe(100000);
  });

  it("adds and withholds tax on the same base", () => {
    const rule = income({ amount: { type: "units", units: 10, rate: 1000 }, taxAdded: 10 });
    expect(getExpectedAmount(rule, "2027-01")).toBe(11000);
    expect(getExpectedAmount({ ...rule, taxWithheld: 10 }, "2027-01")).toBe(10000);
  });

  it.each([
    ["2026-12", 0],
    ["2027-01", 100000],
    ["2027-02", 100000],
    ["2027-03", 0],
  ])("keeps to the first and last month (%s)", (month, expected) => {
    expect(getExpectedAmount(income({ from: "2027-01", until: "2027-02" }), month)).toBe(expected);
  });
});

describe("buildMonthPlan", () => {
  it("subtracts what goes out from what comes in", () => {
    const result = plan({ income: [income({})], bills: [bill({})] }, [], "2027-01");
    expect(result).toMatchObject({ incomeTotal: 100000, outgoingTotal: 80000, left: 20000 });
    expect(result.isConfirmed).toBe(false);
  });

  it("shows a shortfall as a negative amount", () => {
    expect(plan({ bills: [bill({})] }, [], "2027-01").left).toBe(-80000);
  });

  it("replaces an expected entry with the real one, whatever its amount", () => {
    const result = plan({ income: [income({ match: "employer" })] }, [
      movement({ direction: "in", amount: 60000, label: "ＥＭＰＬＯＹＥＲ Inc" }),
    ]);
    expect(result.income).toMatchObject([{ name: "Pay", amount: 60000, status: "actual" }]);
    expect(result.isConfirmed).toBe(true);
  });

  it("keeps the second of two payments from one payer until it arrives", () => {
    const rules = [
      income({ id: "big", name: "Big", match: "payer" }),
      income({
        id: "small",
        name: "Small",
        match: "payer",
        amount: { type: "fixed", amount: 9000 },
      }),
    ];
    const result = plan({ income: rules }, [
      movement({ direction: "in", amount: 12000, label: "Payer" }),
    ]);
    expect(result.income.map(({ name, status }) => [name, status])).toEqual([
      ["Small", "actual"],
      ["Big", "expected"],
    ]);
  });

  it("without bank text accepts only a similar amount", () => {
    const paid = (amount: number) =>
      plan({ income: [income({})] }, [movement({ direction: "in", amount })]).income.length;
    expect(paid(125000)).toBe(1);
    expect(paid(125001)).toBe(2);
  });

  it("keeps late income expected, from today on", () => {
    expect(plan({ income: [income({ day: 5 })] }).income).toMatchObject([
      { status: "expected", date: TODAY },
    ]);
  });

  it("counts rent paid twice in one month", () => {
    const paid = [
      movement({ id: "a", label: "Rent A", amount: 80000 }),
      movement({ id: "b", label: "Rent A", amount: 80000 }),
    ];
    expect(plan({ bills: [bill({ match: "rent" })] }, paid).outgoingTotal).toBe(160000);
  });

  it("does not predict anything for a past month", () => {
    expect(plan({ income: [income({})], bills: [bill({})] }, [], "2026-11")).toMatchObject({
      left: 0,
      isConfirmed: true,
    });
  });

  it("predicts two months ahead, then only card payments", () => {
    const values = { income: [income({})], bills: [bill({}), bill({ id: "card", kind: "card" })] };
    expect(plan(values, [], "2027-02").incomeTotal).toBe(100000);
    const later = plan(values, [], "2027-03");
    expect(later.isBeyondForecast).toBe(true);
    expect(later.income).toEqual([]);
    expect(later.outgoing.map(({ id }) => id)).toEqual(["expected-card"]);
  });

  it("adds recurring payments it found, unless a bill already covers them", () => {
    const detected = [
      movement({ id: "phone", label: "Phone", amount: 3000, date: "2027-01-10" }),
      movement({ id: "rent", label: "Landlord", amount: 79000, date: "2027-01-27" }),
      movement({ id: "card", label: "Card Z", amount: 50000, date: "2027-01-27" }),
    ];
    const bills = [
      bill({}),
      bill({ id: "card", kind: "card", match: "other name, card z", months: { "2027-01": 0 } }),
    ];
    const result = plan({ bills }, [], "2027-01", detected);
    expect(result.outgoing.map(({ name }) => name)).toEqual(["Phone", "Rent"]);
  });

  it("predicts income from past months only while the owner has not listed any", () => {
    const salary = [movement({ direction: "in", date: "2027-01-25", label: "Old salary" })];
    expect(plan({}, [], "2027-01", salary).income).toMatchObject([{ isDetected: true }]);
    expect(plan({ income: [income({ from: "2027-02" })] }, [], "2027-01", salary).income).toEqual(
      [],
    );
  });

  it("takes entries without a bill off an allowance", () => {
    const bills = [
      bill({ kind: "allowance", name: "Other", amount: { type: "fixed", amount: 5000 } }),
    ];
    expect(plan({ bills }, [movement({ amount: 2000 })]).outgoingTotal).toBe(5000);
    expect(plan({ bills }, [movement({ amount: 7000 })]).outgoingTotal).toBe(7000);
  });
});

describe("getUpcomingCardPayments", () => {
  it("adds up the cards of each later month with a set amount", () => {
    const zero = { type: "fixed", amount: 0 } as const;
    const bills = [
      bill({ id: "a", kind: "card", amount: zero, months: { "2027-01": 1, "2027-04": 100 } }),
      bill({ id: "b", kind: "card", amount: zero, months: { "2027-04": 20, "2027-05": 0 } }),
      bill({ id: "c", months: { "2027-04": 999 } }),
    ];
    expect(getUpcomingCardPayments(bills, "2027-01")).toEqual([{ month: "2027-04", amount: 120 }]);
  });
});

describe("projectBalance", () => {
  const project = (values: Partial<SavingsConfig>, balance = 100000) => {
    const full = config(values);
    const plans = ["2026-12", "2027-01"].map((month) =>
      buildMonthPlan({ config: full, movements: [], month, today: TODAY }),
    );
    return projectBalance({ config: full, plans, balance, today: TODAY });
  };

  it("carries the balance from one month to the next", () => {
    const result = project({ income: [income({ day: 28 })], bills: [bill({ day: 27 })] });
    expect(result).toMatchObject([{ end: 120000 }, { end: 140000 }]);
  });

  it("warns only until the date the balance has to be shown", () => {
    const values = { bills: [bill({ until: "2026-12" })] };
    const keep = 50000;
    expect(
      project({ ...values, balance: { keep, until: "2026-12-26" } })[0].breach,
    ).toBeUndefined();
    expect(project({ ...values, balance: { keep, until: "2026-12-27" } })[0].breach).toEqual({
      date: "2026-12-27",
      balance: 20000,
      required: 50000,
    });
    expect(project({ ...values, balance: { floor: 20000 } })[0].breach).toBeUndefined();
    expect(project({ ...values, balance: { floor: 20001 } })[0].breach).toBeDefined();
  });

  it("lowers it for NISA and planned purchases, not for cash goals", () => {
    const goals: Goal[] = [
      { id: "cash", name: "Cash", kind: "savings" },
      { id: "nisa", name: "NISA", kind: "nisa-growth" },
    ];
    const assign = (done: boolean) =>
      project({
        goals,
        assignments: { "2027-01": { cash: { amount: 7000 }, nisa: { amount: 500, done } } },
        withdrawals: [{ id: "w", goalId: "cash", date: "2027-01-09", amount: 30 }],
      })[1].end;
    expect(assign(false)).toBe(100000 - 530);
    expect(assign(true)).toBe(100000 - 30);
  });
});

describe("buildGoalViews", () => {
  const view = (goal: Partial<Goal>, values: Partial<SavingsConfig> = {}, month = "2027-01") =>
    buildGoalViews({
      config: config({
        goals: [{ id: "g", name: "Goal", kind: "purpose", ...goal }],
        ...values,
      }),
      month,
      today: TODAY,
      isMonthConfirmed: (key) => key <= "2026-12",
    })[0];

  it("spreads what is missing over the months before the date", () => {
    const goal = { target: 100000, date: "2027-05-10", opening: 20000 };
    expect(view(goal)).toMatchObject({ needed: 20000, status: "behind", saved: 20000 });
    const assignments = { "2027-01": { g: { amount: 20000 } } };
    expect(view(goal, { assignments })).toMatchObject({ status: "on-track", planned: 20000 });
  });

  it("asks for all of it in the last month, and calls it late afterwards", () => {
    const goal = { target: 1000, date: "2027-02-10" };
    expect(view(goal)).toMatchObject({ needed: 1000 });
    expect(view(goal, {}, "2027-02")).toMatchObject({ needed: 1000, status: "behind" });
    expect(view(goal, {}, "2027-03").status).toBe("late");
  });

  it("counts confirmed months as saved and later ones as planned", () => {
    const assignments = {
      "2026-12": { g: { amount: 10 } },
      "2027-01": { g: { amount: 5 } },
      "2027-02": { g: { amount: 99 } },
    };
    expect(view({}, { assignments })).toMatchObject({ saved: 10, planned: 5, assigned: 5 });
  });

  it("treats spending as progress for a trip but not for savings", () => {
    const values = {
      withdrawals: [{ id: "w", goalId: "g", date: "2026-12-01", amount: 400 }],
    };
    const goal = { target: 1000, opening: 1000 };
    expect(view(goal, values)).toMatchObject({ saved: 1000, available: 600, status: "reached" });
    expect(view({ ...goal, kind: "savings" }, values)).toMatchObject({
      saved: 600,
      available: 600,
      status: "no-target",
    });
  });

  it("spreads the NISA limit over the rest of the year and starts again in January", () => {
    const goal = { kind: "nisa-tsumitate", from: "2027-08" } as const;
    expect(view(goal, {}, "2027-07")).toMatchObject({ needed: 0, status: "not-started" });
    expect(view(goal, {}, "2027-08")).toMatchObject({ needed: 240000, target: 1200000 });
    const assignments = {
      "2027-08": { g: { amount: 240000, done: true } },
      "2027-09": { g: { amount: 240000 } },
    };
    expect(view(goal, { assignments }, "2027-09")).toMatchObject({
      saved: 240000,
      planned: 240000,
    });
    expect(view(goal, { assignments }, "2028-01")).toMatchObject({ saved: 0, needed: 100000 });
  });

  it("caps a NISA target at the yearly limit", () => {
    expect(view({ kind: "nisa-growth", target: 9_000_000 }).target).toBe(2_400_000);
  });

  it("needs nothing while paused, and has no status without a target", () => {
    expect(view({ target: 10, paused: true })).toMatchObject({ needed: 0, status: "paused" });
    expect(view({})).toMatchObject({ needed: null, status: "no-target" });
    expect(view({ monthly: 500 })).toMatchObject({ needed: 500, status: "behind" });
  });
});

describe("suggestAssignments", () => {
  const goals = [
    { id: "a", needed: 300 },
    { id: "b", needed: null },
    { id: "c", needed: 500 },
    { id: "d", needed: 500, paused: true },
  ];

  it("fills goals in order until the money runs out", () => {
    expect(suggestAssignments(goals, 600)).toEqual({ a: 300, b: 0, c: 300 });
    expect(suggestAssignments(goals, 5000)).toEqual({ a: 300, b: 0, c: 500 });
  });

  it("assigns nothing in a month without money left", () => {
    expect(suggestAssignments(goals, -10)).toEqual({ a: 0, b: 0, c: 0 });
  });
});
