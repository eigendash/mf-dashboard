import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { MonthlySummaryTable } from "./monthly-summary-table";

const meta = {
  title: "Info/MonthlySummaryTable",
  component: MonthlySummaryTable,
  tags: ["autodocs"],
} satisfies Meta<typeof MonthlySummaryTable>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    basePath: "/cf",
    months: [
      { month: "2025-03", totalIncome: 300000, totalExpense: 220000 },
      { month: "2025-02", totalIncome: 300000, totalExpense: 340000 },
      { month: "2025-01", totalIncome: 0, totalExpense: 50000 },
    ],
  },
};
