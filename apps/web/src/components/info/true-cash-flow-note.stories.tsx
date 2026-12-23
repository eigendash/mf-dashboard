import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { TrueCashFlowNote } from "./true-cash-flow-note";

const meta = {
  title: "Info/TrueCashFlowNote",
  component: TrueCashFlowNote,
  tags: ["autodocs"],
} satisfies Meta<typeof TrueCashFlowNote>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    through: "2025-03-20",
    years: [
      {
        year: "2025",
        trueIncome: 900000,
        trueExpense: 700000,
        cashFlowIncome: 920000,
        cashFlowExpense: 710000,
      },
    ],
  },
};
