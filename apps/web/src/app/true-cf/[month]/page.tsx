import { getRecategorisedEntries } from "@mf-dashboard/db/queries/recategorised";
import { List, ReceiptText } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryBreakdownClient } from "../../../components/info/category-breakdown/category-breakdown.client";
import { DailySpendingHeatmapClient } from "../../../components/info/daily-spending-heatmap.client";
import { DateFilterProvider } from "../../../components/info/date-filter-context";
import { SankeyDiagramClient } from "../../../components/info/sankey-diagram.client";
import { TransactionTableClient } from "../../../components/info/transaction-table/transaction-table.client";
import { MonthSelectorClient } from "../../../components/layout/month-selector.client";
import { PageLayout } from "../../../components/layout/page-layout";
import { EmptyState } from "../../../components/ui/empty-state";
import { parseMonthString } from "../../../lib/calendar";
import { waitForRuntimeData } from "../../../lib/runtime-rendering";
import {
  buildCategoryData,
  buildDailySpending,
  summarizeMonths,
} from "../../../lib/true-cash-flow";
import { buildGroupPath } from "../../../lib/url";
import { formatCashFlowPageTitle } from "../../cf/[month]/page-title";

const PAGE_TITLE = "True Cash Flow";

// Months are rendered on request so that a build never reads the personal database.
export function generateStaticParams() {
  return [{ month: "_" }];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ month: string }>;
}): Promise<Metadata> {
  const { month } = await params;
  return { title: formatCashFlowPageTitle(month, PAGE_TITLE) };
}

export async function TrueCFMonthContent({ month, groupId }: { month: string; groupId?: string }) {
  await waitForRuntimeData();
  const entries = await getRecategorisedEntries();

  if (!entries || entries.length === 0) {
    return (
      <PageLayout title={PAGE_TITLE}>
        <EmptyState
          icon={ReceiptText}
          title="Recategorised Spending"
          message="The recategorised spending database is not available."
        />
      </PageLayout>
    );
  }

  const months = summarizeMonths(entries).map((summary) => summary.month);
  const monthIndex = months.indexOf(month);
  if (monthIndex === -1) notFound();

  const monthEntries = entries.filter((entry) => entry.date.startsWith(month));
  const previousMonth: string | undefined = months[monthIndex + 1];
  const previousEntries = previousMonth
    ? entries.filter((entry) => entry.date.startsWith(previousMonth))
    : [];
  const income = buildCategoryData(monthEntries, "income");
  const expense = buildCategoryData(monthEntries, "expense");
  const { year, month: monthNumber } = parseMonthString(month);

  const renderBreakdown = (type: "income" | "expense") => {
    const title = type === "income" ? "Income Breakdown" : "Expense Breakdown";
    const data = type === "income" ? income : expense;
    if (data.length === 0) return <EmptyState icon={List} title={title} />;
    return (
      <CategoryBreakdownClient
        title={title}
        data={data}
        type={type}
        prevAmountByCategory={Object.fromEntries(
          buildCategoryData(previousEntries, type).map(({ category, amount }) => [
            category,
            amount,
          ]),
        )}
      />
    );
  };

  return (
    <PageLayout
      title={formatCashFlowPageTitle(month, PAGE_TITLE)}
      options={
        <MonthSelectorClient
          currentMonth={month}
          availableMonths={months}
          basePath={buildGroupPath(groupId, "true-cf")}
        />
      }
    >
      <SankeyDiagramClient
        key={month}
        income={income.map(({ category, amount }) => ({ category, amount }))}
        expense={expense.map(({ category, amount }) => ({ category, amount }))}
      />

      <DateFilterProvider>
        <div className="grid gap-6 grid-cols-1 md:grid-cols-2 md:items-start">
          <div className="space-y-6">
            {renderBreakdown("income")}
            <DailySpendingHeatmapClient
              title="Daily Spending Heatmap"
              year={year}
              monthIndex={monthNumber - 1}
              dailyData={buildDailySpending(monthEntries)}
            />
          </div>
          {renderBreakdown("expense")}
        </div>

        <TransactionTableClient
          transactions={monthEntries.map((entry) => ({
            ...entry,
            isTransfer: false,
            isExcludedFromCalculation: false,
          }))}
          isMonthView
        />
      </DateFilterProvider>
    </PageLayout>
  );
}

export default async function TrueCFMonthPage({ params }: PageProps<"/true-cf/[month]">) {
  const { month } = await params;
  return <TrueCFMonthContent month={month} />;
}
