import { TrueCFMonthContent } from "../../../true-cf/[month]/page";

export { generateMetadata, generateStaticParams } from "../../../true-cf/[month]/page";

export default async function GroupTrueCFMonthPage({
  params,
}: PageProps<"/[groupId]/true-cf/[month]">) {
  const { groupId, month } = await params;

  return <TrueCFMonthContent month={month} groupId={groupId} />;
}
