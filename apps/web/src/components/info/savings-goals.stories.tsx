import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";
import { buildGoalViews, type Goal, type SavingsConfig } from "../../lib/savings";
import { SavingsGoals } from "./savings-goals.client";

const goals: Goal[] = [
  { id: "trip", name: "Summer trip", kind: "purpose", target: 210000, date: "2027-08-10" },
  { id: "cash", name: "Cash savings", kind: "savings", monthly: 30000, opening: 100000 },
  { id: "tsumitate", name: "NISA Tsumitate", kind: "nisa-tsumitate", target: 600000 },
  { id: "growth", name: "NISA Growth", kind: "nisa-growth", paused: true },
  { id: "idea", name: "Someday", kind: "purpose" },
  { id: "old", name: "Old trip", kind: "purpose", opening: 5000, archived: true },
];

function viewArgs(assignments: SavingsConfig["assignments"][string]) {
  const config: SavingsConfig = {
    version: 1,
    revision: 0,
    income: [],
    bills: [],
    balance: {},
    goals,
    assignments: { "2027-01": assignments },
    withdrawals: [],
  };
  return {
    goals: buildGoalViews({
      config,
      month: "2027-01",
      today: "2027-01-10",
      isMonthConfirmed: () => false,
    }),
    storedGoals: goals,
    assignments,
  };
}

const meta = {
  title: "Info/SavingsGoals",
  component: SavingsGoals,
  tags: ["autodocs"],
  parameters: { nextjs: { appDirectory: true } },
  args: {
    ...viewArgs({ trip: { amount: 30000 }, tsumitate: { amount: 50000, done: true } }),
    withdrawals: [],
    revision: 0,
    month: "2027-01",
    today: "2027-01-10",
    left: 100000,
    canAssign: true,
    canEdit: true,
  },
} satisfies Meta<typeof SavingsGoals>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const FillSuggested: Story = {
  args: { ...viewArgs({}), left: 70000 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Fill suggested" }));
    await expect(canvas.getByLabelText("Summer trip amount for Jan 2027")).toHaveValue("30,000");
    await expect(canvas.getByLabelText("Cash savings amount for Jan 2027")).toHaveValue("30,000");
    // The third goal gets what is left, not all it needs.
    await expect(canvas.getByLabelText("NISA Tsumitate amount for Jan 2027")).toHaveValue("10,000");
    await expect(canvas.getByText("¥0 still to assign")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Save amounts" })).toBeEnabled();
  },
};

export const TooMuch: Story = {
  args: { ...viewArgs({}), left: 10000 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByLabelText("Someday amount for Jan 2027");
    await userEvent.clear(field);
    await userEvent.type(field, "12000");
    await userEvent.tab();
    await expect(canvas.getByText("¥2,000 too much")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Save amounts" })).toBeDisabled();
  },
};

export const LowersAnAmountThatIsOver: Story = {
  args: { ...viewArgs({ trip: { amount: 30000 } }), left: 10000 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByLabelText("Summer trip amount for Jan 2027");
    await userEvent.clear(field);
    await userEvent.type(field, "20000");
    await userEvent.tab();
    await expect(canvas.getByRole("button", { name: "Save amounts" })).toBeEnabled();
  },
};

export const TooFarAhead: Story = { args: { canAssign: false } };

export const ReadOnly: Story = { args: { canEdit: false } };

export const Empty: Story = { args: { goals: [], storedGoals: [], assignments: {} } };
