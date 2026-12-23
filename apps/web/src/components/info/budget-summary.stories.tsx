import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { BudgetSummary } from "./budget-summary";

const meta = {
  title: "Info/BudgetSummary",
  component: BudgetSummary,
  tags: ["autodocs"],
} satisfies Meta<typeof BudgetSummary>;

export default meta;
type Story = StoryObj<typeof meta>;

const yearOverall = {
  spent: 450000,
  months: 3,
  allowanceToDate: 480000,
  yearAllowance: 1920000,
  averagePerMonth: 150000,
  status: "within" as const,
};

export const CurrentMonth: Story = {
  args: {
    month: "2025-03",
    isCurrent: true,
    day: 12,
    daysInMonth: 31,
    latestDate: "2025-03-10",
    monthOverall: { spent: 40000, limit: 100000, status: "fast", overCount: 1, lineCount: 6 },
    yearOverall,
  },
};

export const OverBudget: Story = {
  args: {
    ...CurrentMonth.args,
    month: "2025-02",
    isCurrent: false,
    day: 28,
    daysInMonth: 28,
    monthOverall: { spent: 120000, limit: 100000, status: "over", overCount: 3, lineCount: 6 },
    yearOverall: { ...yearOverall, spent: 500000, status: "fast" },
  },
};

export const NoData: Story = {
  args: {
    ...CurrentMonth.args,
    latestDate: null,
    monthOverall: { spent: 0, limit: 100000, status: "no-data", overCount: 0, lineCount: 6 },
  },
};
