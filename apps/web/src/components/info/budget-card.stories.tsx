import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { BudgetLineView } from "../../lib/budget";
import { BudgetCard } from "./budget-card";

const meta = {
  title: "Info/BudgetCard",
  component: BudgetCard,
  tags: ["autodocs"],
} satisfies Meta<typeof BudgetCard>;

export default meta;
type Story = StoryObj<typeof meta>;

const line = (id: string, spent: number, status: BudgetLineView["status"]): BudgetLineView => ({
  id,
  label: `Category ${id.toUpperCase()}`,
  mode: "monthly",
  group: "day-to-day",
  limit: 20000,
  spent,
  status,
  year: {
    spent: 60000,
    months: 3,
    allowanceToDate: 60000,
    yearAllowance: 240000,
    averagePerMonth: 20000,
    status: "within",
  },
  breakdown: [],
});

export const NeedsAttention: Story = {
  args: {
    href: "/budget",
    view: {
      day: 12,
      daysInMonth: 31,
      monthOverall: { spent: 60000, limit: 100000, status: "fast", overCount: 1, lineCount: 4 },
      lines: [
        line("a", 5000, "within"),
        line("b", 26000, "over"),
        line("c", 15000, "fast"),
        line("d", 14000, "fast"),
      ],
    },
  },
};

export const OnTrack: Story = {
  args: {
    href: "/budget",
    view: {
      ...NeedsAttention.args.view,
      monthOverall: { spent: 20000, limit: 100000, status: "within", overCount: 0, lineCount: 4 },
      lines: [line("a", 5000, "within")],
    },
  },
};
