import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { SavingsSpendingDialog } from "./savings-spending-dialog.client";

const meta = {
  title: "Info/SavingsSpendingDialog",
  component: SavingsSpendingDialog,
  tags: ["autodocs"],
  args: {
    goalName: "Summer trip",
    available: 120000,
    withdrawals: [
      { id: "a", goalId: "trip", date: "2027-02-10", amount: 80000, note: "Flights" },
      { id: "b", goalId: "trip", date: "2027-03-02", amount: 5000 },
    ],
    today: "2027-03-10",
    isPending: false,
    error: null,
    onAdd: fn(),
    onRemove: fn(),
    onClose: fn(),
  },
} satisfies Meta<typeof SavingsSpendingDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Empty: Story = { args: { withdrawals: [] } };
