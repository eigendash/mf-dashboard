"use client";

import { useId, useState, type FormEvent } from "react";
import { formatCurrency } from "../../lib/format";
import {
  MAX_SAVINGS_AMOUNT,
  NISA_LIMITS,
  isNisa,
  type Goal,
  type GoalKind,
} from "../../lib/savings";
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
import { MonthSelect } from "../ui/month-select";
import { NumberField } from "../ui/number-field";
import { Select } from "../ui/select";

const GOAL_KINDS: Record<GoalKind, string> = {
  purpose: "Something to pay for",
  savings: "Cash savings",
  "nisa-tsumitate": "NISA Tsumitate",
  "nisa-growth": "NISA Growth",
};

const KIND_OPTIONS = Object.entries(GOAL_KINDS).map(([value, label]) => ({ value, label }));

interface SavingsGoalDialogProps {
  /** The goal to edit, or a new one with only an id. */
  goal: Goal;
  isNew: boolean;
  month: string;
  isPending: boolean;
  error: string | null;
  onSave: (goal: Goal) => void;
  onClose: () => void;
}

export function SavingsGoalDialog({
  goal,
  isNew,
  month,
  isPending,
  error,
  onSave,
  onClose,
}: SavingsGoalDialogProps) {
  const id = useId();
  const [draft, setDraft] = useState(goal);
  const change = (values: Partial<Goal>) => setDraft((current) => ({ ...current, ...values }));
  const nisa = isNisa(draft.kind);
  const limit = isNisa(draft.kind) ? NISA_LIMITS[draft.kind] : MAX_SAVINGS_AMOUNT;
  const year = Number(month.slice(0, 4));
  const amountField = (key: "target" | "monthly" | "opening", max = MAX_SAVINGS_AMOUNT) => (
    <NumberField
      id={`${id}-${key}`}
      value={draft[key] ?? null}
      min={0}
      max={max}
      step={1000}
      disabled={isPending}
      onValueChange={(value) => change({ [key]: value === null ? undefined : Math.round(value) })}
    />
  );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { date, monthly, openingYear, ...rest } = draft;
    onSave({
      ...rest,
      name: draft.name.trim(),
      target: nisa && draft.target !== undefined ? Math.min(draft.target, limit) : draft.target,
      ...(nisa
        ? draft.opening
          ? { openingYear: openingYear ?? year }
          : {}
        : { date, monthly: date ? undefined : monthly }),
    });
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !isPending && onClose()}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div>
            <DialogTitle>{isNew ? "Add goal" : "Edit goal"}</DialogTitle>
            <DialogDescription className="mt-1">
              With an amount and a date, the page works out what each month needs.
            </DialogDescription>
          </div>
          <DialogCloseButton />
        </div>
        <form onSubmit={submit} className="mt-4 space-y-4">
          <FormField label="Name" htmlFor={`${id}-name`}>
            <Input
              id={`${id}-name`}
              value={draft.name}
              onChange={(event) => change({ name: event.target.value })}
              maxLength={80}
              required
              disabled={isPending}
            />
          </FormField>
          <FormField label="Type" htmlFor={`${id}-kind`}>
            <Select
              id={`${id}-kind`}
              options={KIND_OPTIONS}
              value={draft.kind}
              onChange={(kind) => change({ kind: kind as GoalKind })}
              disabled={isPending}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={nisa ? "Target per year" : "Target"} htmlFor={`${id}-target`}>
              {amountField("target", limit)}
              {nisa && (
                <p className="text-sm text-muted-foreground">
                  Yearly limit {formatCurrency(limit)}, used if empty
                </p>
              )}
            </FormField>
            {!nisa && (
              <FormField label="Needed by" htmlFor={`${id}-date`}>
                <Input
                  id={`${id}-date`}
                  type="date"
                  value={draft.date ?? ""}
                  onChange={(event) => change({ date: event.target.value || undefined })}
                  disabled={isPending}
                />
              </FormField>
            )}
            {!nisa && !draft.date && (
              <FormField label="Or a fixed amount per month" htmlFor={`${id}-monthly`}>
                {amountField("monthly")}
              </FormField>
            )}
            <FormField label="Start" htmlFor={`${id}-from`}>
              <MonthSelect
                id={`${id}-from`}
                value={draft.from}
                onChange={(from) => change({ from })}
                start={month}
                emptyLabel="Right away"
                disabled={isPending}
              />
            </FormField>
            <FormField
              label={nisa ? `Already contributed in ${draft.openingYear ?? year}` : "Already saved"}
              htmlFor={`${id}-opening`}
            >
              {amountField("opening")}
            </FormField>
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex justify-end">
            <Button type="submit" disabled={isPending || draft.name.trim() === ""}>
              {isPending ? "Saving…" : "Save goal"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
