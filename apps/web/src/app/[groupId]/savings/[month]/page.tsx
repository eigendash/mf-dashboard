import { getAllGroups, getAvailableMonths, isDatabaseAvailable } from "@mf-dashboard/db";
import type { Metadata } from "next";
import { generateMetadata as generateSavingsMetadata } from "../../../savings/[month]/page";
import { SavingsContent } from "../../../savings/savings-content";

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
}: PageProps<"/[groupId]/savings/[month]">): Promise<Metadata> {
  const { month } = await params;
  return generateSavingsMetadata({
    params: Promise.resolve({ month }),
    searchParams: Promise.resolve({}),
  });
}

export default async function GroupSavingsMonthPage({
  params,
}: PageProps<"/[groupId]/savings/[month]">) {
  const { groupId, month } = await params;

  return <SavingsContent month={month} groupId={groupId} />;
}
