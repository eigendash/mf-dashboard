import { getMonthlySummaries } from "@mf-dashboard/db";
import { getRecategorisedEntries } from "@mf-dashboard/db/queries/recategorised";
import { ReceiptText } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { AnnualTotals } from "../../components/info/annual-totals";
import { CategoryBreakdownClient } from "../../components/info/category-breakdown/category-breakdown.client";
import { MonthlyIncomeExpenseChartClient } from "../../components/info/monthly-income-expense-chart.client";
import { MonthlySummaryTable } from "../../components/info/monthly-summary-table";
import { createBreakdowns } from "../../components/info/transaction-stats-utils";
import { TransactionStatsClient } from "../../components/info/transaction-stats.client";
import { TransactionTableClient } from "../../components/info/transaction-table/transaction-table.client";
import { TrueCashFlowNote } from "../../components/info/true-cash-flow-note";
import { YearSection } from "../../components/info/year-section";
import { PageLayout } from "../../components/layout/page-layout";
import { EmptyState } from "../../components/ui/empty-state";
import { groupAndSum, mapToSortedArray } from "../../lib/aggregation";
import { waitForRuntimeData } from "../../lib/runtime-rendering";
import { buildTripData, sumAmounts, summarizeMonths } from "../../lib/true-cash-flow";
import { buildGroupPath } from "../../lib/url";
import { CFTabContent, CFTabs, CFTabSelector } from "../cf/_components/cf-tabs";

export const metadata: Metadata = {
  title: "True Cash Flow",
};

const MAX_CATEGORIES = 10;

// The recategorised data covers every account, so groupId only keeps links inside the group.
export async function TrueCFContent({ groupId }: { groupId?: string }) {
  await waitForRuntimeData();
  const entries = await getRecategorisedEntries();

  if (!entries || entries.length === 0) {
    return (
      <PageLayout title="True Cash Flow">
        <EmptyState
          icon={ReceiptText}
          title="Recategorised Spending"
          message="The recategorised spending database is not available."
        />
      </PageLayout>
    );
  }

  const months = summarizeMonths(entries);
  const years = [...new Set(months.map(({ month }) => month.slice(0, 4)))];
  const trips = buildTripData(entries);
  const basePath = buildGroupPath(groupId, "true-cf");

  // The regrouped data covers all accounts, so it is compared with all accounts.
  const cashFlowMonths = await getMonthlySummaries();
  const comparison = years.map((year) => {
    const cashFlowYear = cashFlowMonths.filter(({ month }) => month.startsWith(year));
    const inYear = months.filter(({ month }) => month.startsWith(year));
    return {
      year,
      trueIncome: inYear.reduce((sum, item) => sum + item.totalIncome, 0),
      trueExpense: inYear.reduce((sum, item) => sum + item.totalExpense, 0),
      cashFlowIncome: cashFlowYear.reduce((sum, item) => sum + item.totalIncome, 0),
      cashFlowExpense: cashFlowYear.reduce((sum, item) => sum + item.totalExpense, 0),
    };
  });

  const summaryContent = (
    <>
      <TrueCashFlowNote through={entries[0].date} years={comparison} />

      <MonthlyIncomeExpenseChartClient data={months} groupId={groupId} path="true-cf" />

      {years.map((year, index) => {
        const yearEntries = entries.filter((entry) => entry.date.startsWith(year));
        const income = yearEntries.filter((entry) => entry.type === "income");
        const expense = yearEntries.filter((entry) => entry.type === "expense");
        const totalIncome = sumAmounts(yearEntries, "income");
        const totalExpense = sumAmounts(yearEntries, "expense");
        const incomeCategories = mapToSortedArray(
          groupAndSum(
            income,
            (entry) => entry.subCategory ?? "その他",
            (entry) => entry.amount,
          ),
        );
        const expenseCategories = mapToSortedArray(
          groupAndSum(
            expense,
            (entry) => entry.category,
            (entry) => entry.amount,
          ),
        );

        return (
          <YearSection
            key={year}
            year={year}
            net={totalIncome - totalExpense}
            defaultOpen={index === 0}
          >
            <AnnualTotals income={totalIncome} expense={totalExpense} />

            <TransactionStatsClient
              year={year}
              income={createBreakdowns(incomeCategories, "income", income)}
              expense={createBreakdowns(expenseCategories, "expense", expense, MAX_CATEGORIES)}
              showLabels={false}
            />

            <MonthlySummaryTable
              months={months.filter(({ month }) => month.startsWith(year))}
              basePath={basePath}
            />
          </YearSection>
        );
      })}

      {trips.length > 0 && (
        <div className="space-y-2">
          <CategoryBreakdownClient title="Trip Costs" data={trips} type="expense" />
          <p className="text-sm text-muted-foreground">
            Travel bookings that are not matched to a trip are left out.
          </p>
        </div>
      )}
    </>
  );

  const transactions = entries.map((entry) => ({
    ...entry,
    isTransfer: false,
    isExcludedFromCalculation: false,
  }));

  return (
    <Suspense>
      <CFTabs>
        <PageLayout title="True Cash Flow" options={<CFTabSelector />}>
          <CFTabContent
            summaryContent={summaryContent}
            transactionsContent={
              <TransactionTableClient transactions={transactions} showYearSelector />
            }
          />
        </PageLayout>
      </CFTabs>
    </Suspense>
  );
}

export default function TrueCFPage() {
  return <TrueCFContent />;
}
