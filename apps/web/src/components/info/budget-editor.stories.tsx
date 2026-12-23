import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { BudgetEditor } from "./budget-editor.client";

const meta = {
  title: "Info/BudgetEditor",
  component: BudgetEditor,
  tags: ["autodocs"],
  parameters: { nextjs: { appDirectory: true } },
} satisfies Meta<typeof BudgetEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    lines: [
      {
        id: "food",
        label: "Food",
        limit: 30000,
        mode: "monthly",
        group: "day-to-day",
        averagePerMonth: 21000,
      },
      {
        id: "travel",
        label: "Travel",
        limit: 10000,
        mode: "yearly",
        group: "day-to-day",
        averagePerMonth: 21000,
      },
      {
        id: "housing",
        label: "Housing",
        limit: 80000,
        mode: "monthly",
        group: "fixed",
        averagePerMonth: 80000,
      },
    ],
  },
};
