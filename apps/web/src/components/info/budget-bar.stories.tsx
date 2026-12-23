import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { BudgetBar } from "./budget-bar";

const meta = {
  title: "Info/BudgetBar",
  component: BudgetBar,
  tags: ["autodocs"],
} satisfies Meta<typeof BudgetBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Within: Story = {
  args: { label: "Example", spent: 6000, total: 20000, status: "within", marker: 0.5 },
};
export const AheadOfPace: Story = { args: { ...Within.args, spent: 15000, status: "fast" } };
export const Over: Story = { args: { ...Within.args, spent: 32000, status: "over" } };
