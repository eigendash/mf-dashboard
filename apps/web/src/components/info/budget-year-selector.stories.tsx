import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { BudgetYearSelector } from "./budget-year-selector.client";

const meta = {
  title: "Info/BudgetYearSelector",
  component: BudgetYearSelector,
  tags: ["autodocs"],
  parameters: { nextjs: { appDirectory: true } },
} satisfies Meta<typeof BudgetYearSelector>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    basePath: "/budget",
    lines: [
      { id: "groceries", label: "Groceries" },
      { id: "travel", label: "Travel" },
    ],
    lineId: "groceries",
    years: ["2025", "2024"],
    year: "2025",
  },
};
