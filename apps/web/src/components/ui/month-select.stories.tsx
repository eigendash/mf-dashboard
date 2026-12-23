import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { MonthSelect } from "./month-select";

const meta = {
  title: "UI/MonthSelect",
  component: MonthSelect,
  tags: ["autodocs"],
  args: { start: "2027-01", value: "2027-03", onChange: fn(), "aria-label": "Month" },
  decorators: [
    (Story) => (
      <div className="w-52">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MonthSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Empty: Story = { args: { value: undefined, emptyLabel: "No end" } };
