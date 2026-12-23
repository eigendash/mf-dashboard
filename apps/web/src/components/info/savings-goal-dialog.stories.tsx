import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, userEvent } from "storybook/test";
import { SavingsGoalDialog } from "./savings-goal-dialog.client";

const meta = {
  title: "Info/SavingsGoalDialog",
  component: SavingsGoalDialog,
  tags: ["autodocs"],
  args: {
    goal: {
      id: "trip",
      name: "Summer trip",
      kind: "purpose",
      target: 200000,
      date: "2027-08-01",
    },
    isNew: false,
    month: "2027-01",
    isPending: false,
    error: null,
    onSave: fn(),
    onClose: fn(),
  },
} satisfies Meta<typeof SavingsGoalDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Edit: Story = {};

export const New: Story = {
  args: { isNew: true, goal: { id: "new", name: "", kind: "purpose" } },
  play: async ({ args }) => {
    await userEvent.type(await screen.findByLabelText("Name"), "Ski trip");
    await userEvent.click(screen.getByRole("button", { name: "Save goal" }));
    await expect(args.onSave).toHaveBeenCalledWith(
      expect.objectContaining({ id: "new", name: "Ski trip", kind: "purpose" }),
    );
  },
};

export const Nisa: Story = {
  args: { goal: { id: "nisa", name: "NISA Tsumitate", kind: "nisa-tsumitate", from: "2027-08" } },
};

export const Failed: Story = {
  args: { error: "Could not save. Your changes are still here." },
};
