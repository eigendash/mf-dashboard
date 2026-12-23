import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { PieChart } from "./pie-chart";

const meta = {
  title: "Charts/PieChart",
  component: PieChart,
  tags: ["autodocs"],
} satisfies Meta<typeof PieChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    title: "Spending Breakdown",
    data: [
      { name: "Food", value: 80000 },
      { name: "Housing", value: 120000 },
      { name: "Utilities", value: 20000 },
      { name: "Communication", value: 15000 },
      { name: "Transportation", value: 10000 },
      { name: "Hobbies & Entertainment", value: 30000 },
    ],
  },
};

export const WithDefaultColors: Story = {
  args: {
    title: "Asset Allocation",
    useCustomColors: false,
    data: [
      { name: "Deposits", value: 5000000 },
      { name: "Stocks", value: 3000000 },
      { name: "Mutual Funds", value: 2000000 },
    ],
  },
};

export const LegendOnly: Story = {
  args: {
    title: "Spending Breakdown",
    showLabels: false,
    data: [
      { name: "A category with a long name", value: 80000 },
      { name: "Another category with a long name", value: 120000 },
    ],
  },
};
