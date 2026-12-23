import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { SavingsNotes } from "./savings-notes";

const meta = {
  title: "Info/SavingsNotes",
  component: SavingsNotes,
  tags: ["autodocs"],
  args: {
    today: "2026-12-23",
    left: 50000,
    assigned: 60000,
    rule: { until: "2027-03-31" },
    balance: {
      month: "2027-01",
      end: 300000,
      breach: { date: "2027-01-27", balance: 200000, required: 250000 },
    },
    cashGoals: 100000,
    cashAfterCards: -20000,
  },
} satisfies Meta<typeof SavingsNotes>;

export default meta;
type Story = StoryObj<typeof meta>;

export const All: Story = {};

export const AfterTheBalanceDate: Story = { args: { today: "2027-04-01" } };

export const None: Story = {
  args: {
    assigned: 0,
    rule: {},
    balance: undefined,
    cashGoals: 0,
  },
};
