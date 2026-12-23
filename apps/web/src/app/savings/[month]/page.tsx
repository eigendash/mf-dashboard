import { getAvailableMonths, isDatabaseAvailable } from "@mf-dashboard/db";
import type { Metadata } from "next";
import { formatMonth } from "../../../lib/format";
import { SavingsContent } from "../savings-content";

export async function generateStaticParams() {
  if (!isDatabaseAvailable()) return [{ month: "_" }];
  const months = await getAvailableMonths();
  if (months.length === 0) return [{ month: "_" }];
  return months.map(({ month }) => ({ month }));
}

export async function generateMetadata({
  params,
}: PageProps<"/savings/[month]">): Promise<Metadata> {
  const { month } = await params;
  return {
    title: /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? `Savings - ${formatMonth(month)}` : "Savings",
  };
}

export default async function SavingsMonthPage({ params }: PageProps<"/savings/[month]">) {
  const { month } = await params;
  return <SavingsContent month={month} />;
}
