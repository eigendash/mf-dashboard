import { getAvailableMonths, isDatabaseAvailable } from "@mf-dashboard/db";
import type { Metadata } from "next";
import { formatMonth } from "../../../lib/format";
import { BudgetContent } from "../budget-content";

export async function generateStaticParams() {
  if (!isDatabaseAvailable()) return [{ month: "_" }];
  const months = await getAvailableMonths();
  if (months.length === 0) return [{ month: "_" }];
  return months.map(({ month }) => ({ month }));
}

export async function generateMetadata({
  params,
}: PageProps<"/budget/[month]">): Promise<Metadata> {
  const { month } = await params;
  return {
    title: /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? `Budget - ${formatMonth(month)}` : "Budget",
  };
}

export default async function BudgetMonthPage({ params }: PageProps<"/budget/[month]">) {
  const { month } = await params;
  return <BudgetContent month={month} />;
}
