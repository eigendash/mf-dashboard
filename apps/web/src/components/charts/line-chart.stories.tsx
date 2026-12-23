import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { LineChart } from "./line-chart";

const meta = {
  title: "Charts/LineChart",
  component: LineChart,
  tags: ["autodocs"],
} satisfies Meta<typeof LineChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    title: "Asset Trend",
    xAxisKey: "month",
    data: [
      { month: "Jan", "Total Assets": 10000000, "Net Assets": 8000000 },
      { month: "Feb", "Total Assets": 10200000, "Net Assets": 8200000 },
      { month: "Mar", "Total Assets": 10500000, "Net Assets": 8500000 },
      { month: "Apr", "Total Assets": 10300000, "Net Assets": 8300000 },
      { month: "May", "Total Assets": 10800000, "Net Assets": 8800000 },
      { month: "Jun", "Total Assets": 11000000, "Net Assets": 9000000 },
    ],
    lines: [
      { dataKey: "Total Assets", name: "Total Assets", color: "#3b82f6" },
      { dataKey: "Net Assets", name: "Net Assets", color: "#22c55e" },
    ],
  },
};

export const SingleLine: Story = {
  args: {
    title: "Monthly Savings",
    xAxisKey: "month",
    data: [
      { month: "Jan", Savings: 500000 },
      { month: "Feb", Savings: 520000 },
      { month: "Mar", Savings: 480000 },
      { month: "Apr", Savings: 550000 },
    ],
    lines: [{ dataKey: "Savings", name: "Savings", color: "#8b5cf6" }],
  },
};
