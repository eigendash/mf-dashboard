import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { AlertDialog } from "./alert-dialog";

const meta = {
  title: "UI/AlertDialog",
  component: AlertDialog,
  tags: ["autodocs"],
} satisfies Meta<typeof AlertDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    open: true,
    onOpenChange: fn(),
    title: "Discard changes?",
    description: "Your changes have not been saved.",
    cancelLabel: "Keep editing",
    confirmLabel: "Discard",
    onConfirm: fn(),
  },
};
