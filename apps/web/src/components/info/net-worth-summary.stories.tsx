import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { NetWorthSummaryView } from "./net-worth-summary";

const meta = {
  title: "Info/NetWorthSummary",
  component: NetWorthSummaryView,
  tags: ["autodocs"],
} satisfies Meta<typeof NetWorthSummaryView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { totalAssets: 5000000, cash: 3000000, liabilities: 800000 },
};
export const NetDebt: Story = { args: { totalAssets: 500000, cash: 300000, liabilities: 800000 } };
