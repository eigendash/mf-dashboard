import { isDatabaseAvailable } from "@mf-dashboard/db";
import type { Metadata } from "next";
import { loadBudget } from "../../../../../lib/budget-config";
import { BudgetYearContent, getBudgetYearParams } from "../../../budget-year-content";

export async function generateStaticParams() {
  const params = isDatabaseAvailable() ? await getBudgetYearParams() : [];
  return params.length > 0 ? params : [{ line: "_", year: "_" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/budget/category/[line]/[year]">): Promise<Metadata> {
  const { line, year } = await params;
  const { config } = await loadBudget();
  const match = config?.lines.find(({ id }) => encodeURIComponent(id) === line || id === line);
  return { title: match ? `${match.label} - ${year}` : "Budget" };
}

export default async function BudgetYearPage({
  params,
}: PageProps<"/budget/category/[line]/[year]">) {
  return <BudgetYearContent {...await params} />;
}
