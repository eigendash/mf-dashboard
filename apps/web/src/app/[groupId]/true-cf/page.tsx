import { TrueCFContent } from "../../true-cf/page";

export { metadata } from "../../true-cf/page";

export default async function GroupTrueCFPage({ params }: PageProps<"/[groupId]/true-cf">) {
  const { groupId } = await params;

  return <TrueCFContent groupId={groupId} />;
}
