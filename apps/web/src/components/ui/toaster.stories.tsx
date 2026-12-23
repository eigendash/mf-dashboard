import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "./button";
import { showToast, Toaster } from "./toaster";

const meta = {
  title: "UI/Toaster",
  component: Toaster,
  tags: ["autodocs"],
} satisfies Meta<typeof Toaster>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <>
      <Button onClick={() => showToast({ title: "Saved" })}>Show message</Button>
      <Toaster />
    </>
  ),
};
