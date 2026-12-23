import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";
import type { BudgetYearMonth, BudgetYearTransaction } from "../../lib/budget-year";
import { BudgetYearTransactions } from "./budget-year-transactions.client";

const spent = [12000, 26000, 18000, 0, 21500, 9000];
const months = Array.from({ length: 12 }, (_, index): BudgetYearMonth => {
  const amount = spent[index];
  return {
    month: `2025-${String(index + 1).padStart(2, "0")}`,
    spent: amount ?? 0,
    limit: 20000,
    status: amount === undefined ? "no-data" : amount > 20000 ? "over" : "within",
  };
});
const transactions = spent.flatMap((amount, index): BudgetYearTransaction[] =>
  amount === 0
    ? []
    : [
        {
          id: index + 1,
          date: `2025-${String(index + 1).padStart(2, "0")}-10`,
          category: "食料品",
          description: `Shop ${index + 1}`,
          amount,
          type: "expense",
          isTransfer: false,
          isExcludedFromCalculation: false,
          accountName: "Card A",
        },
      ],
);

const meta = {
  title: "Info/BudgetYearTransactions",
  component: BudgetYearTransactions,
  tags: ["autodocs"],
  parameters: { nextjs: { appDirectory: true } },
  args: { mode: "monthly", months, transactions },
  decorators: [
    (Story) => (
      <div className="space-y-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof BudgetYearTransactions>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Monthly: Story = {};

export const Yearly: Story = { args: { mode: "yearly" } };

export const MonthSelected: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole("button", { name: /^Feb 2025/ }));
    await expect(await canvas.findByText("1 expense,", { exact: false })).toBeVisible();
    await expect(canvas.queryByText("Shop 1")).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Show all months" }));
    await expect((await canvas.findAllByText("Shop 1")).length).toBeGreaterThan(0);
  },
};

export const Empty: Story = { args: { transactions: [] } };
