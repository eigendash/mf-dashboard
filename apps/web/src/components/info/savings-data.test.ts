import { describe, expect, it, vi } from "vitest";
import type { Movement } from "../../lib/savings";
import { detectRecurring } from "./savings-data";

vi.mock("@mf-dashboard/db/queries/account", () => ({}));
vi.mock("@mf-dashboard/db/queries/holding", () => ({}));
vi.mock("@mf-dashboard/db/queries/transaction", () => ({}));
vi.mock("./bank-cashflow-forecast", () => ({}));

const paid = (date: string, label: string): Movement => ({
  id: `${label}-${date}`,
  date,
  amount: 3000,
  direction: "out",
  label,
  category: null,
  subCategory: null,
  isCard: false,
});

describe("detectRecurring", () => {
  it("repeats monthly payments in the two months after this one", () => {
    const history = ["2026-10-10", "2026-11-10", "2026-12-10"].map((date) => paid(date, "Phone"));
    expect(
      detectRecurring([...history, paid("2026-11-20", "Once")], "2026-12-23").map(
        ({ date, label, amount }) => [date, label, amount],
      ),
    ).toEqual([
      ["2027-01-10", "Phone", 3000],
      ["2027-02-10", "Phone", 3000],
    ]);
  });
});
