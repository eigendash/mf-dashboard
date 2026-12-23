interface TypeBadgeProps {
  type: string;
  isTransfer: boolean | null;
}

const TYPE_LABELS: Record<string, string> = {
  income: "Income",
  expense: "Expense",
  transfer: "Transfer",
};

export function TypeBadge({ type, isTransfer }: TypeBadgeProps) {
  // Plain text: the amount already carries the colour.
  const label = isTransfer ? "Transfer" : (TYPE_LABELS[type] ?? type);
  return <span className="text-sm text-muted-foreground">{label}</span>;
}
