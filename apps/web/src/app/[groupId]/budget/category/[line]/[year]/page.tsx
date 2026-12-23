import { getAllGroups, isDatabaseAvailable } from "@mf-dashboard/db";
import type { Metadata } from "next";
import { BudgetYearContent, getBudgetYearParams } from "../../../../../budget/budget-year-content";
import { generateMetadata as generateBudgetYearMetadata } from "../../../../../budget/category/[line]/[year]/page";

const EMPTY = [{ groupId: "_", line: "_", year: "_" }];

export async function generateStaticParams() {
  if (!isDatabaseAvailable()) return EMPTY;
  const groups = (await getAllGroups()).filter((group) => !group.isCurrent);
  const params = await Promise.all(
    groups.map(async ({ id }) =>
      (await getBudgetYearParams(id)).map((item) => ({ groupId: id, ...item })),
    ),
  );
  return params.some((items) => items.length > 0) ? params.flat() : EMPTY;
}

export async function generateMetadata({
  params,
}: PageProps<"/[groupId]/budget/category/[line]/[year]">): Promise<Metadata> {
  const { line, year } = await params;
  return generateBudgetYearMetadata({
    params: Promise.resolve({ line, year }),
    searchParams: Promise.resolve({}),
  });
}

export default async function GroupBudgetYearPage({
  params,
}: PageProps<"/[groupId]/budget/category/[line]/[year]">) {
  return <BudgetYearContent {...await params} />;
}
