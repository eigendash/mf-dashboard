"use client";

import { Trash2 } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { formatCurrency, formatDate } from "../../lib/format";
import { MAX_SAVINGS_AMOUNT, type Withdrawal } from "../../lib/savings";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogCloseButton,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "../ui/dialog";
import { FormField } from "../ui/form-field";
import { Input } from "../ui/input";
import { NumberField } from "../ui/number-field";

interface SavingsSpendingDialogProps {
  goalName: string;
  available: number;
  withdrawals: Withdrawal[];
  today: string;
  isPending: boolean;
  error: string | null;
  onAdd: (values: Pick<Withdrawal, "date" | "amount" | "note">) => void;
  onRemove: (id: string) => void;
  onClose: () => void;
}

/** Money taken out of a goal, such as flights for a trip. */
export function SavingsSpendingDialog({
  goalName,
  available,
  withdrawals,
  today,
  isPending,
  error,
  onAdd,
  onRemove,
  onClose,
}: SavingsSpendingDialogProps) {
  const id = useId();
  const [amount, setAmount] = useState<number | null>(null);
  const [date, setDate] = useState(today);
  const [note, setNote] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!amount || !date) return;
    onAdd({ amount: Math.round(amount), date, note: note.trim() || undefined });
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !isPending && onClose()}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div>
            <DialogTitle>Money used from {goalName}</DialogTitle>
            <DialogDescription className="mt-1">
              {formatCurrency(available)} available. A date in the future is planned spending.
            </DialogDescription>
          </div>
          <DialogCloseButton />
        </div>
        {withdrawals.length > 0 && (
          <ul className="mt-4 divide-y" aria-label="Recorded spending">
            {withdrawals.map((item) => (
              <li key={item.id} className="flex items-center gap-3 py-1 text-sm">
                <span className="shrink-0 text-muted-foreground">{formatDate(item.date)}</span>
                <span className="min-w-0 flex-1 truncate">{item.note ?? "Spending"}</span>
                <span className="tabular-nums">{formatCurrency(item.amount)}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove ${item.note ?? "spending"} of ${formatCurrency(item.amount)}`}
                  onClick={() => onRemove(item.id)}
                  disabled={isPending}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={submit} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Amount" htmlFor={`${id}-amount`}>
              <NumberField
                id={`${id}-amount`}
                value={amount}
                onValueChange={setAmount}
                min={0}
                max={MAX_SAVINGS_AMOUNT}
                step={1000}
                disabled={isPending}
              />
            </FormField>
            <FormField label="Date" htmlFor={`${id}-date`}>
              <Input
                id={`${id}-date`}
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                required
                disabled={isPending}
              />
            </FormField>
          </div>
          <FormField label="Note" htmlFor={`${id}-note`}>
            <Input
              id={`${id}-note`}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={200}
              disabled={isPending}
            />
          </FormField>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex justify-end">
            <Button type="submit" disabled={isPending || !amount || !date}>
              {isPending ? "Saving…" : "Record"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
