import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AnnualTotals } from "./annual-totals";

const meta = {
  title: "Info/AnnualTotals",
  component: AnnualTotals,
  tags: ["autodocs"],
} satisfies Meta<typeof AnnualTotals>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Surplus: Story = {
  args: { income: 6000000, expense: 4500000 },
};

export const Deficit: Story = {
  args: { income: 4000000, expense: 4500000 },
};
