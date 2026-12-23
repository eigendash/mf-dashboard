import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { ReactNode } from "react";
import { FinanceChatChart } from "./finance-chat-chart";

const meta = {
  component: FinanceChatChart,
  parameters: { layout: "centered" },
  decorators: [
    (Story: () => ReactNode) => <div className="w-[36rem] max-w-full p-4">{Story()}</div>,
  ],
} satisfies Meta<typeof FinanceChatChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const MonthlyTrend: Story = {
  args: {
    chart: {
      title: "Monthly Income and Expenses",
      chartType: "line",
      series: [
        { name: "Income", amountType: "income" },
        { name: "Expenses", amountType: "expense" },
      ],
      data: [
        { label: "Apr", values: [420_000, 310_000] },
        { label: "May", values: [430_000, 325_000] },
        { label: "Jun", values: [425_000, 298_000] },
      ],
    },
  },
};

export const ExpenseBreakdown: Story = {
  args: {
    chart: {
      title: "Spending Breakdown",
      chartType: "pie",
      series: [{ name: "Expenses", amountType: "expense" }],
      data: [
        { label: "Housing", values: [120_000] },
        { label: "Food", values: [65_000] },
        { label: "Transportation", values: [28_000] },
        { label: "Other", values: [42_000] },
      ],
    },
  },
};

export const LiabilityBalances: Story = {
  args: {
    chart: {
      title: "Liability Balances",
      chartType: "bar",
      series: [{ name: "Liabilities", amountType: "liability" }],
      data: [
        { label: "Mortgage", values: [20_000_000] },
        { label: "Card", values: [120_000] },
      ],
    },
  },
};
