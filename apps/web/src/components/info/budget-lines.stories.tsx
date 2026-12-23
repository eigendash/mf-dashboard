import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CalendarDays } from "lucide-react";
import type { BudgetLineView } from "../../lib/budget";
import { BudgetLineList } from "./budget-lines";

const meta = {
  title: "Info/BudgetLineList",
  component: BudgetLineList,
  tags: ["autodocs"],
} satisfies Meta<typeof BudgetLineList>;

export default meta;
type Story = StoryObj<typeof meta>;

const line = (
  id: string,
  label: string,
  spent: number,
  status: BudgetLineView["status"],
  mode: BudgetLineView["mode"] = "monthly",
): BudgetLineView => ({
  id,
  label,
  mode,
  group: "day-to-day",
  limit: 20000,
  spent,
  status,
  year: {
    spent: spent * 3,
    months: 3,
    allowanceToDate: 60000,
    yearAllowance: 240000,
    averagePerMonth: spent,
    status,
  },
  breakdown: spent
    ? [{ name: "食料品", amount: spent, category: "食費", subCategory: "食料品" }]
    : [],
});

export const Monthly: Story = {
  args: {
    title: "Monthly budgets",
    icon: CalendarDays,
    month: "2025-03",
    isCurrent: true,
    paceFraction: 0.5,
    transactionsPath: "/cf/2025-03/",
    basePath: "/budget",
    lines: [
      line("a", "Within pace", 6000, "within"),
      line("b", "Ahead of pace", 15000, "fast"),
      line("c", "Over the limit", 26000, "over"),
    ],
  },
};

export const Yearly: Story = {
  args: {
    ...Monthly.args,
    title: "Yearly budgets",
    description: "Judged on the calendar year, not on one month.",
    lines: [
      line("a", "Lumpy but on track", 18000, "within", "yearly"),
      line("b", "Ahead of pace", 40000, "fast", "yearly"),
      line("c", "Over the year", 90000, "over", "yearly"),
    ],
  },
};

export const NoData: Story = {
  args: { ...Monthly.args, lines: [line("a", "Nothing recorded", 0, "no-data")] },
};

export const Empty: Story = {
  args: { ...Monthly.args, lines: [] },
};
