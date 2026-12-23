import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Info, TriangleAlert } from "lucide-react";
import { Alert } from "./alert";

const meta = {
  title: "UI/Alert",
  component: Alert,
  tags: ["autodocs"],
} satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { icon: Info, children: "Something worth knowing." } };
export const Warning: Story = {
  args: { icon: TriangleAlert, variant: "warning", children: "Something to act on." },
};
