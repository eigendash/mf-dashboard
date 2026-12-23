import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { BarChart } from "./bar-chart";

const meta = {
  title: "Charts/BarChart",
  component: BarChart,
  tags: ["autodocs"],
} satisfies Meta<typeof BarChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    title: "Monthly Spending",
    xAxisKey: "month",
    data: [
      { month: "Jan", Food: 80000, Housing: 120000, Utilities: 20000 },
      { month: "Feb", Food: 75000, Housing: 120000, Utilities: 25000 },
      { month: "Mar", Food: 85000, Housing: 120000, Utilities: 18000 },
      { month: "Apr", Food: 90000, Housing: 120000, Utilities: 15000 },
      { month: "May", Food: 78000, Housing: 120000, Utilities: 12000 },
      { month: "Jun", Food: 82000, Housing: 120000, Utilities: 18000 },
    ],
    bars: [
      { dataKey: "Food", name: "Food", color: "#ef4444", stackId: "stack" },
      { dataKey: "Housing", name: "Housing", color: "#3b82f6", stackId: "stack" },
      { dataKey: "Utilities", name: "Utilities", color: "#f59e0b", stackId: "stack" },
    ],
  },
};

export const SingleBar: Story = {
  args: {
    title: "Monthly Income",
    xAxisKey: "month",
    data: [
      { month: "Jan", Income: 400000 },
      { month: "Feb", Income: 420000 },
      { month: "Mar", Income: 380000 },
      { month: "Apr", Income: 450000 },
    ],
    bars: [{ dataKey: "Income", name: "Income", color: "#22c55e" }],
  },
};
