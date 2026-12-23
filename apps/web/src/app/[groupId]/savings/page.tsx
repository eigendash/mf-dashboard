import { SavingsContent } from "../../savings/savings-content";

export { metadata } from "../../savings/page";

export default async function GroupSavingsPage({ params }: PageProps<"/[groupId]/savings">) {
  const { groupId } = await params;

  return <SavingsContent groupId={groupId} />;
}
