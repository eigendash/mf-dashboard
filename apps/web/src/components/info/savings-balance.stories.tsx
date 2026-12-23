import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { SavingsBalance } from "./savings-balance";

const meta = {
  title: "Info/SavingsBalance",
  component: SavingsBalance,
  tags: ["autodocs"],
  args: {
    bankBalance: 500000,
    cardDebt: 60000,
    balance: { month: "2027-01", end: 646000 },
  },
} satisfies Meta<typeof SavingsBalance>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const OwesMoreThanTheBank: Story = {
  args: {
    cardDebt: 800000,
    balance: { month: "2027-01", end: -20000 },
  },
};

export const NoProjection: Story = { args: { cardDebt: 0, balance: undefined } };
