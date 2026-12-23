import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { RadarChart } from "./radar-chart";

const meta = {
  title: "Charts/RadarChart",
  component: RadarChart,
  tags: ["autodocs"],
} satisfies Meta<typeof RadarChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    categories: [
      { name: "Emergency Fund", score: 20, maxScore: 25 },
      { name: "Savings Rate", score: 17, maxScore: 25 },
      { name: "Diversification", score: 14, maxScore: 20 },
      { name: "Asset Growth", score: 10, maxScore: 15 },
      { name: "Spending Stability", score: 15, maxScore: 15 },
    ],
  },
};

export const LowScores: Story = {
  args: {
    categories: [
      { name: "Emergency Fund", score: 5, maxScore: 25 },
      { name: "Savings Rate", score: 3, maxScore: 25 },
      { name: "Diversification", score: 4, maxScore: 20 },
      { name: "Asset Growth", score: 2, maxScore: 15 },
      { name: "Spending Stability", score: 5, maxScore: 15 },
    ],
  },
};

export const PerfectScores: Story = {
  args: {
    categories: [
      { name: "Emergency Fund", score: 25, maxScore: 25 },
      { name: "Savings Rate", score: 25, maxScore: 25 },
      { name: "Diversification", score: 20, maxScore: 20 },
      { name: "Asset Growth", score: 15, maxScore: 15 },
      { name: "Spending Stability", score: 15, maxScore: 15 },
    ],
  },
};
