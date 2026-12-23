import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ChartTooltipContent } from "./chart-tooltip";

const meta = {
  title: "Charts/ChartTooltip",
  component: ChartTooltipContent,
  tags: ["autodocs"],
} satisfies Meta<typeof ChartTooltipContent>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    children: (
      <>
        <div className="font-medium">Jan 2026</div>
        <div className="text-muted-foreground">Expenses: ¥150,000</div>
      </>
    ),
  },
};

export const WithMultipleLines: Story = {
  name: "Multiple Lines",
  args: {
    children: (
      <>
        <div className="font-medium mb-1">Jan 2026 net result</div>
        <div className="space-y-0.5">
          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Income</span>
            <span className="text-income">¥350,000</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Expenses</span>
            <span className="text-expense">¥250,000</span>
          </div>
          <div className="flex justify-between gap-4 border-t pt-1 mt-1">
            <span className="font-medium">Net</span>
            <span className="text-balance-positive font-medium">¥100,000</span>
          </div>
        </div>
      </>
    ),
  },
};

export const CategoryBreakdown: Story = {
  name: "Category Breakdown",
  args: {
    children: (
      <>
        <div className="font-medium mb-1">Food</div>
        <div className="text-muted-foreground">¥80,000 (32%)</div>
      </>
    ),
  },
};
