import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { YearSection } from "./year-section";

const meta = {
  title: "Info/YearSection",
  component: YearSection,
  tags: ["autodocs"],
  args: { year: "2025", net: 250000, children: "Year content" },
} satisfies Meta<typeof YearSection>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};
export const Open: Story = { args: { defaultOpen: true } };
