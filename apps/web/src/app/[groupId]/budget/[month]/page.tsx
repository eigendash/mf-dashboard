import { getAllGroups, getAvailableMonths, isDatabaseAvailable } from "@mf-dashboard/db";
import type { Metadata } from "next";
import { generateMetadata as generateBudgetMetadata } from "../../../budget/[month]/page";
import { BudgetContent } from "../../../budget/budget-content";

export async function generateStaticParams() {
  if (!isDatabaseAvailable()) return [{ groupId: "_", month: "_" }];
  const groups = (await getAllGroups()).filter((g) => !g.isCurrent);
  if (groups.length === 0) return [{ groupId: "_", month: "_" }];

  const params: { groupId: string; month: string }[] = [];

  for (const group of groups) {
    const months = await getAvailableMonths(group.id);
    for (const { month } of months) {
      params.push({ groupId: group.id, month });
    }
  }

  return params;
}

export async function generateMetadata({
  params,
}: PageProps<"/[groupId]/budget/[month]">): Promise<Metadata> {
  const { month } = await params;
  return generateBudgetMetadata({
    params: Promise.resolve({ month }),
    searchParams: Promise.resolve({}),
  });
}

export default async function GroupBudgetMonthPage({
  params,
}: PageProps<"/[groupId]/budget/[month]">) {
  const { groupId, month } = await params;

  return <BudgetContent month={month} groupId={groupId} />;
}
