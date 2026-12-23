"use client";

import { SlidersHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition, type FormEvent } from "react";
import { withBasePath } from "../../lib/base-path";
import { MAX_BUDGET_LIMIT, type BudgetGroup, type BudgetMode } from "../../lib/budget";
import { formatCurrency } from "../../lib/format";
import { AlertDialog } from "../ui/alert-dialog";
import { Button } from "../ui/button";
import { Checkbox } from "../ui/checkbox";
import {
  Dialog,
  DialogCloseButton,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { NumberField } from "../ui/number-field";
import { Select } from "../ui/select";
import { showToast } from "../ui/toaster";

export interface EditableBudgetLine {
  id: string;
  label: string;
  limit: number;
  mode: BudgetMode;
  group: BudgetGroup;
  /** Average actually spent per month this year. */
  averagePerMonth: number;
}

interface BudgetEditorProps {
  lines: EditableBudgetLine[];
}

const MODE_OPTIONS = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];

export function BudgetEditor({ lines }: BudgetEditorProps) {
  const router = useRouter();
  const pastId = useId();
  const [open, setOpen] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [draft, setDraft] = useState(lines);
  const [applyToPast, setApplyToPast] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const isDirty = draft.some((line, index) => {
    const saved = lines[index];
    return line.limit !== saved?.limit || line.mode !== saved.mode;
  });
  const dayToDay = draft
    .filter((line) => line.group === "day-to-day")
    .reduce((total, line) => total + line.limit, 0);

  function change(id: string, values: Partial<EditableBudgetLine>) {
    setDraft((current) => current.map((line) => (line.id === id ? { ...line, ...values } : line)));
  }

  function handleOpenChange(next: boolean) {
    if (!next && isPending) return;
    if (!next && isDirty) {
      setConfirmDiscard(true);
      return;
    }
    setOpen(next);
    if (next) {
      setDraft(lines);
      setApplyToPast(false);
      setError(null);
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const response = await fetch(withBasePath("/api/budget"), {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          applyToPast,
          lines: draft.map(({ id, limit, mode }) => ({ id, limit, mode })),
        }),
      }).catch(() => null);

      if (!response?.ok) {
        setError("Could not save the budget. Your changes are still here.");
        return;
      }

      setOpen(false);
      showToast({ title: "Budget saved" });
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger>
        <Button type="button" variant="outline">
          <SlidersHorizontal aria-hidden="true" />
          Edit limits
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl flex-col p-0">
        <div className="flex items-start justify-between gap-3 border-b px-6 py-4">
          <div>
            <DialogTitle>Budget limits</DialogTitle>
            <DialogDescription className="mt-1">
              Yen per month. A yearly budget allows twelve times the figure over a calendar year.
            </DialogDescription>
          </div>
          <DialogCloseButton />
        </div>
        <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
          <ul className="min-h-0 flex-1 divide-y overflow-y-auto px-6">
            {draft.map((line) => (
              <li
                key={line.id}
                className="grid grid-cols-[1fr_7.5rem] items-center gap-x-3 gap-y-2 py-3 sm:grid-cols-[1fr_10rem_7.5rem]"
              >
                <div className="col-span-2 sm:col-span-1">
                  <p className="text-sm font-medium">
                    {line.label}
                    {line.group === "fixed" ? " (fixed)" : ""}
                  </p>
                  <p className="text-sm text-muted-foreground tabular-nums">
                    Average spent {formatCurrency(line.averagePerMonth)}
                  </p>
                </div>
                <NumberField
                  aria-label={`${line.label} limit per month`}
                  value={line.limit}
                  min={0}
                  max={MAX_BUDGET_LIMIT}
                  step={1000}
                  onValueChange={(value) => change(line.id, { limit: Math.round(value ?? 0) })}
                  disabled={isPending}
                />
                <Select
                  aria-label={`${line.label} period`}
                  options={MODE_OPTIONS}
                  value={line.mode}
                  onChange={(mode) => change(line.id, { mode: mode as BudgetMode })}
                  disabled={isPending}
                />
              </li>
            ))}
          </ul>
          <div className="space-y-3 border-t px-6 py-4">
            <div className="flex items-center gap-2">
              <Checkbox
                id={pastId}
                checked={applyToPast}
                onCheckedChange={setApplyToPast}
                disabled={isPending}
              />
              <label htmlFor={pastId} className="text-sm">
                Also judge past months by the new limits
              </label>
            </div>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground tabular-nums">
                Day-to-day total: {formatCurrency(dayToDay)} a month
              </p>
              <Button type="submit" disabled={isPending || (!isDirty && !applyToPast)}>
                {isPending ? "Saving…" : "Save"}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
      <AlertDialog
        open={confirmDiscard}
        onOpenChange={setConfirmDiscard}
        title="Discard changes?"
        description="Your new limits have not been saved."
        cancelLabel="Keep editing"
        confirmLabel="Discard"
        onConfirm={() => {
          setConfirmDiscard(false);
          setOpen(false);
        }}
      />
    </Dialog>
  );
}
