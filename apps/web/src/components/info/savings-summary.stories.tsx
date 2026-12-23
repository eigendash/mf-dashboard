import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import type { MonthEntry, MonthPlan } from "../../lib/savings";
import { SavingsSummary } from "./savings-summary";

const entry = (values: Partial<MonthEntry>): MonthEntry => ({
  id: values.name ?? "entry",
  name: "Entry",
  date: "2027-01-25",
  amount: 1000,
  status: "expected",
  isCard: false,
  ...values,
});

const plan: MonthPlan = {
  month: "2027-01",
  isBeyondForecast: false,
  income: [
    entry({ name: "Side job", amount: 50000, status: "actual", date: "2027-01-10" }),
    entry({ name: "Salary", amount: 250000 }),
  ],
  outgoing: [
    entry({ name: "Card A", amount: 60000, status: "actual", date: "2027-01-04", isCard: true }),
    entry({ name: "Rent", amount: 90000 }),
    entry({ name: "Phone", amount: 4000, isDetected: true }),
  ],
  incomeTotal: 300000,
  outgoingTotal: 154000,
  left: 146000,
  isConfirmed: false,
};

const meta = {
  title: "Info/SavingsSummary",
  component: SavingsSummary,
  tags: ["autodocs"],
  args: {
    plan,
    assigned: 80000,
  },
} satisfies Meta<typeof SavingsSummary>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const OpenEntries: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "3 entries" }));
    await waitFor(() => expect(canvas.getByText("Expected, from past months")).toBeVisible());
    await waitFor(() => expect(canvas.getByText("Phone")).toBeVisible());
  },
};

export const Short: Story = {
  args: { plan: { ...plan, incomeTotal: 100000, left: -54000 }, assigned: 0 },
};

export const TooFarAhead: Story = {
  args: {
    plan: { ...plan, isBeyondForecast: true, income: [], incomeTotal: 0, left: -154000 },
    assigned: 0,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Left to assign")).toBeVisible();
    await expect(canvas.queryByText("Short this month")).toBeNull();
  },
};
