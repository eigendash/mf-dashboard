import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { buildBudgetView } from "../../lib/budget";
import { BudgetHistory } from "./budget-history";

const view = buildBudgetView({
  today: "2025-04-12",
  month: "2025-04",
  config: {
    version: 1,
    lines: [
      {
        id: "food",
        label: "Food",
        limit: 30000,
        mode: "monthly",
        group: "day-to-day",
        rules: [{ category: "食費" }],
        catchAll: true,
      },
      {
        id: "travel",
        label: "Travel",
        limit: 10000,
        mode: "yearly",
        group: "day-to-day",
        rules: [{ category: "旅行" }],
      },
      {
        id: "housing",
        label: "Housing",
        limit: 80000,
        mode: "monthly",
        group: "fixed",
        rules: [{ category: "住宅" }],
      },
    ],
  },
  rows: [
    ["2025-01", "食費", 28000],
    ["2025-01", "住宅", 80000],
    ["2025-02", "食費", 36000],
    ["2025-02", "旅行", 90000],
    ["2025-04", "食費", 14000],
  ].map(([month, category, amount]) => ({
    month: month as string,
    date: `${month}-05`,
    category: category as string,
    subCategory: null,
    description: null,
    amount: amount as number,
  })),
});

const meta = {
  title: "Info/BudgetHistory",
  component: BudgetHistory,
  tags: ["autodocs"],
  parameters: { nextjs: { appDirectory: true } },
} satisfies Meta<typeof BudgetHistory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    years: view.history,
    lines: view.lines,
    selectedMonth: "2025-04",
    basePath: "/budget",
  },
};
