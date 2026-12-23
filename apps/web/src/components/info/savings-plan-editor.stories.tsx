import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { SavingsPlanEditor } from "./savings-plan-editor.client";

const meta = {
  title: "Info/SavingsPlanEditor",
  component: SavingsPlanEditor,
  tags: ["autodocs"],
  parameters: { nextjs: { appDirectory: true } },
  args: {
    revision: 0,
    month: "2027-01",
    income: [
      {
        id: "freelance",
        name: "Freelance",
        day: 31,
        amount: { type: "workdays", hours: 8, rate: 2000 },
        months: { "2027-01": 100000 },
      },
    ],
    bills: [
      {
        id: "rent",
        name: "Rent",
        kind: "bill",
        day: 27,
        amount: { type: "fixed", amount: 90000 },
        match: "landlord",
      },
    ],
    balance: { keep: 300000, until: "2027-03-31" },
  },
} satisfies Meta<typeof SavingsPlanEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

export const Income: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Income & bills" }));
    await userEvent.click(await screen.findByRole("button", { name: /^Freelance/ }));
    await waitFor(() => expect(screen.getByLabelText("Hours per working day")).toBeVisible());
    await expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  },
};

export const Bills: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Income & bills" }));
    await userEvent.click(await screen.findByRole("tab", { name: "Bills & cards" }));
    await userEvent.click(await screen.findByRole("button", { name: /^Rent/ }));
    await userEvent.click(await screen.findByRole("button", { name: "Add month" }));
    await expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
  },
};

export const Balance: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Income & bills" }));
    await userEvent.click(await screen.findByRole("tab", { name: "Bank balance" }));
    await expect(await screen.findByLabelText("Until")).toHaveValue("2027-03-31");
  },
};
