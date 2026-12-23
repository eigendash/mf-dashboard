import { getMonthlySummaries } from "@mf-dashboard/db";
import { mfUrls } from "@mf-dashboard/meta/urls";
import type { Metadata } from "next";
import { Suspense } from "react";
import { AnnualTotals } from "../../components/info/annual-totals";
import { BankCashFlowForecast } from "../../components/info/bank-cashflow-forecast";
import { MonthlyIncomeExpenseChart } from "../../components/info/monthly-income-expense-chart";
import { MonthlySummaryTable } from "../../components/info/monthly-summary-table";
import { TransactionStats } from "../../components/info/transaction-stats";
import { TransactionTable } from "../../components/info/transaction-table/transaction-table";
import { YearSection } from "../../components/info/year-section";
import { PageLayout } from "../../components/layout/page-layout";
import { CFTabContent, CFTabs, CFTabSelector } from "./_components/cf-tabs";

export const metadata: Metadata = {
  title: "Cash Flow",
};

export async function CFContent({ groupId }: { groupId?: string }) {
  const monthlySummaries = await getMonthlySummaries({ groupId });

  // Group summaries by year
  const summariesByYear = monthlySummaries.reduce(
    (acc, summary) => {
      const year = summary.month.substring(0, 4);
      if (!acc[year]) {
        acc[year] = [];
      }
      acc[year].push(summary);
      return acc;
    },
    {} as Record<string, typeof monthlySummaries>,
  );

  // Build href with groupId prefix
  const cfPath = groupId ? `/${groupId}/cf` : "/cf";

  const summaryContent = (
    <>
      {/* Monthly chart */}
      <MonthlyIncomeExpenseChart groupId={groupId} />

      <BankCashFlowForecast groupId={groupId} />

      {/* Monthly summaries list by year */}
      {Object.entries(summariesByYear)
        .sort(([a], [b]) => b.localeCompare(a))
        .map(([year, summaries], index) => {
          const yearIncome = summaries.reduce((sum, s) => sum + s.totalIncome, 0);
          const yearExpense = summaries.reduce((sum, s) => sum + s.totalExpense, 0);

          return (
            <YearSection
              key={year}
              year={year}
              net={yearIncome - yearExpense}
              defaultOpen={index === 0}
            >
              <AnnualTotals income={yearIncome} expense={yearExpense} />

              <TransactionStats year={year} groupId={groupId} />

              <MonthlySummaryTable months={summaries} basePath={cfPath} />
            </YearSection>
          );
        })}
    </>
  );

  const transactionsContent = <TransactionTable groupId={groupId} showYearSelector />;

  return (
    <Suspense>
      <CFTabs>
        <PageLayout title="Cash Flow" href={mfUrls.cashFlow} options={<CFTabSelector />}>
          <CFTabContent summaryContent={summaryContent} transactionsContent={transactionsContent} />
        </PageLayout>
      </CFTabs>
    </Suspense>
  );
}

export default function PLPage() {
  return <CFContent />;
}
