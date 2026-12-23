import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { TreemapChart } from "./treemap-chart";

const meta = {
  title: "Charts/TreemapChart",
  component: TreemapChart,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
  },
  decorators: [
    (Story) => (
      <div style={{ width: "400px" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TreemapChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    data: [
      { name: "ItemA", value: 5000000, color: "var(--color-chart-1)" },
      { name: "ItemB", value: 3000000, color: "var(--color-chart-2)" },
      { name: "ItemC", value: 2000000, color: "var(--color-chart-3)" },
      { name: "ItemD", value: 500000, color: "var(--color-chart-4)" },
    ],
    height: 200,
  },
};

export const LongNames: Story = {
  name: "Long Names",
  args: {
    data: [
      {
        name: "eMAXIS Slim All-World Equity (All Country)",
        value: 5000000,
        color: "var(--color-chart-1)",
      },
      {
        name: "Rakuten US Equity Index Fund",
        value: 3000000,
        color: "var(--color-chart-2)",
      },
      { name: "SBI V S&P500 Index", value: 2000000, color: "var(--color-chart-3)" },
    ],
    height: 200,
  },
};

export const ManyItems: Story = {
  name: "Many Items",
  args: {
    data: [
      { name: "ItemA", value: 3000000, color: "var(--color-chart-1)" },
      { name: "ItemB", value: 2500000, color: "var(--color-chart-2)" },
      { name: "ItemC", value: 2000000, color: "var(--color-chart-3)" },
      { name: "ItemD", value: 1500000, color: "var(--color-chart-4)" },
      { name: "ItemE", value: 1200000, color: "var(--color-chart-5)" },
      { name: "ItemF", value: 1000000, color: "var(--color-chart-1)" },
      { name: "ItemG", value: 800000, color: "var(--color-chart-2)" },
      { name: "ItemH", value: 600000, color: "var(--color-chart-3)" },
    ],
    height: 250,
  },
};

export const SingleItem: Story = {
  name: "Single Item",
  args: {
    data: [{ name: "Main Item", value: 10000000, color: "var(--color-chart-1)" }],
    height: 200,
  },
};
