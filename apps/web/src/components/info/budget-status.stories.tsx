import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { BudgetStatusBadge } from "./budget-status";

const meta = {
  title: "Info/BudgetStatusBadge",
  component: BudgetStatusBadge,
  tags: ["autodocs"],
} satisfies Meta<typeof BudgetStatusBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Within: Story = { args: { status: "within" } };
export const AheadOfPace: Story = { args: { status: "fast" } };
export const Over: Story = { args: { status: "over", label: "Over by ¥1,200" } };
export const NoData: Story = { args: { status: "no-data" } };
