import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { SavingsCardPayments } from "./savings-card-payments";

const meta = {
  title: "Info/SavingsCardPayments",
  component: SavingsCardPayments,
  tags: ["autodocs"],
  args: {
    payments: [
      { month: "2027-03", amount: 50000 },
      { month: "2027-04", amount: 400000 },
      { month: "2027-05", amount: 80000 },
    ],
  },
} satisfies Meta<typeof SavingsCardPayments>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Empty: Story = { args: { payments: [] } };
