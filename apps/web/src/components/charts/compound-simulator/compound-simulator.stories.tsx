import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CompoundSimulator } from "./compound-simulator";

const meta = {
  title: "Charts/CompoundSimulator",
  component: CompoundSimulator,
  tags: ["autodocs"],
  parameters: {
    a11y: {
      config: {
        rules: [
          // base-ui NumberField generates internal IDs for aria-controls that axe cannot resolve in test environments
          { id: "aria-valid-attr-value", enabled: false },
        ],
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="w-[800px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof CompoundSimulator>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {},
};

export const WithInitialAmount: Story = {
  args: {
    defaultInitialAmount: 1000000,
  },
};

export const WithLargeInitialAmount: Story = {
  args: {
    defaultInitialAmount: 5000000,
    title: "Mutual Fund Simulation",
  },
};

export const WithPortfolioContext: Story = {
  args: {
    defaultInitialAmount: 3500000,
    defaultMonthlyContribution: 50000,
    defaultAnnualReturnRate: 7.2,
    portfolioContext: {
      initialAmountSource: "Your total investments",
      monthlyContributionSource: "Estimated from 50% of monthly surplus (¥100,000)",
      annualReturnRateSource: "Annualized return over the past 12 months",
      currentTotalAssets: 8000000,
      savingsRate: 25,
    },
  },
};

export const WithPartialContext: Story = {
  args: {
    defaultInitialAmount: 2000000,
    defaultMonthlyContribution: 30000,
    portfolioContext: {
      initialAmountSource: "Your total investments",
      currentTotalAssets: 5000000,
    },
  },
};

export const LowSavingsRate: Story = {
  args: {
    defaultInitialAmount: 500000,
    defaultMonthlyContribution: 10000,
    defaultAnnualReturnRate: 3,
    portfolioContext: {
      initialAmountSource: "Your total investments",
      monthlyContributionSource: "Estimated from 50% of monthly surplus (¥20,000)",
      annualReturnRateSource: "Annualized return over the past 12 months",
      currentTotalAssets: 1500000,
      savingsRate: 5,
    },
  },
};

export const WithWithdrawalRate: Story = {
  args: {
    defaultInitialAmount: 5_000_000,
    defaultWithdrawalRate: 4,
    defaultWithdrawalYears: 25,
  },
};

export const WithWithdrawalAmount: Story = {
  args: {
    defaultInitialAmount: 5_000_000,
    defaultWithdrawalMode: "amount",
    defaultMonthlyWithdrawal: 200_000,
    defaultWithdrawalYears: 25,
  },
};

export const WithAge: Story = {
  args: {
    defaultInitialAmount: 5_000_000,
    defaultMonthlyContribution: 50_000,
    defaultCurrentAge: 30,
  },
};

export const WithSP500Preset: Story = {
  args: {
    defaultInitialAmount: 1_000_000,
    defaultMonthlyContribution: 50_000,
    defaultAnnualReturnRate: 10,
  },
};

export const WithSecurityFeatures: Story = {
  args: {
    defaultInitialAmount: 5_000_000,
    defaultMonthlyContribution: 50_000,
    defaultWithdrawalMode: "amount",
    defaultMonthlyWithdrawal: 200_000,
    defaultWithdrawalYears: 30,
    defaultCurrentAge: 30,
  },
};

export const WithCustomDefaults: Story = {
  args: {
    defaultInitialAmount: 2_000_000,
    defaultMonthlyContribution: 80_000,
    defaultAnnualReturnRate: 7.5,
    defaultInflationRate: 3,
    defaultContributionYears: 20,
    defaultWithdrawalStartYear: 25,
    defaultWithdrawalYears: 35,
    defaultExpenseRatio: 0.05,
    defaultVolatility: 18,
    defaultCurrentAge: 35,
  },
};
