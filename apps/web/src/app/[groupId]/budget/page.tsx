import { BudgetContent } from "../../budget/budget-content";

export { metadata } from "../../budget/page";

export default async function GroupBudgetPage({ params }: PageProps<"/[groupId]/budget">) {
  const { groupId } = await params;

  return <BudgetContent groupId={groupId} />;
}
