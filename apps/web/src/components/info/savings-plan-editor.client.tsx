"use client";

import { Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { formatCurrency, formatMonth } from "../../lib/format";
import {
  MAX_SAVINGS_AMOUNT,
  getExpectedAmount,
  type AmountRule,
  type BalanceRule,
  type Bill,
  type BillKind,
  type IncomeRule,
} from "../../lib/savings";
import { AlertDialog } from "../ui/alert-dialog";
import { Button } from "../ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../ui/collapsible";
import {
  Dialog,
  DialogCloseButton,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { FormField } from "../ui/form-field";
import { Input } from "../ui/input";
import { MonthSelect } from "../ui/month-select";
import { NumberField } from "../ui/number-field";
import { Select } from "../ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { createId, useSavingsChange } from "./use-savings-change";

const AMOUNT_TYPES = [
  { value: "fixed", label: "Fixed amount" },
  { value: "units", label: "Hours or units × rate" },
  { value: "workdays", label: "Working days × hours × rate" },
];

const EMPTY_AMOUNT: Record<AmountRule["type"], AmountRule> = {
  fixed: { type: "fixed", amount: 0 },
  units: { type: "units", units: 0, rate: 0 },
  workdays: { type: "workdays", hours: 8, rate: 0 },
};

const BILL_KINDS: { value: BillKind; label: string }[] = [
  { value: "bill", label: "Bill" },
  { value: "card", label: "Card payment" },
  { value: "allowance", label: "Allowance for everything else" },
];

type Item = IncomeRule | Bill;

interface ItemEditorProps {
  item: Item;
  month: string;
  disabled: boolean;
  onChange: (values: Partial<IncomeRule & Bill>) => void;
  onRemove: () => void;
}

function ItemEditor({ item, month, disabled, onChange, onRemove }: ItemEditorProps) {
  const id = useId();
  const { amount, months = {} } = item;
  const isBill = "kind" in item;
  const number = (
    key: string,
    label: string,
    value: number | undefined,
    set: (value: number) => void,
    { max = MAX_SAVINGS_AMOUNT, step = 1000, min = 0 } = {},
  ) => (
    <FormField label={label} htmlFor={`${id}-${key}`}>
      <NumberField
        id={`${id}-${key}`}
        value={value ?? 0}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onValueChange={(next) => set(next ?? min)}
      />
    </FormField>
  );
  const setMonths = (next: Record<string, number>) =>
    onChange({ months: Object.keys(next).length > 0 ? next : undefined });
  const setMonthKey = (from: string, to: string) => {
    const { [from]: value, ...rest } = months;
    setMonths({ ...rest, [to]: value });
  };
  // The next month without an amount of its own.
  const nextMonth = () => {
    let next = month;
    while (next in months) {
      const [year, number_] = next.split("-").map(Number);
      next = number_ === 12 ? `${year + 1}-01` : `${year}-${String(number_ + 1).padStart(2, "0")}`;
    }
    return next;
  };

  return (
    <li className="py-3">
      <Collapsible defaultOpen={item.name === ""}>
        <CollapsibleTrigger className="w-full py-1">
          <span className="min-w-0 flex-1 truncate text-sm font-medium">
            {item.name || (isBill ? "New bill" : "New income")}
          </span>
          <span className="text-sm text-muted-foreground tabular-nums">
            {formatCurrency(getExpectedAmount(item, month))} in {formatMonth(month)}
          </span>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="mt-3 grid gap-4 pl-5 sm:grid-cols-2">
            <FormField label="Name" htmlFor={`${id}-name`}>
              <Input
                id={`${id}-name`}
                value={item.name}
                maxLength={80}
                required
                disabled={disabled}
                onChange={(event) => onChange({ name: event.target.value })}
              />
            </FormField>
            {isBill ? (
              <FormField label="Type" htmlFor={`${id}-kind`}>
                <Select
                  id={`${id}-kind`}
                  options={BILL_KINDS}
                  value={item.kind}
                  disabled={disabled}
                  onChange={(kind) => onChange({ kind: kind as BillKind })}
                />
              </FormField>
            ) : (
              <FormField
                label="Amount is"
                htmlFor={`${id}-type`}
                description="Working days are Monday to Friday of the month before, without Japanese public holidays."
              >
                <Select
                  id={`${id}-type`}
                  options={AMOUNT_TYPES}
                  value={amount.type}
                  disabled={disabled}
                  onChange={(type) =>
                    onChange({ amount: EMPTY_AMOUNT[type as AmountRule["type"]] })
                  }
                />
              </FormField>
            )}
            {amount.type === "fixed" &&
              number("amount", "Usual amount per month", amount.amount, (value) =>
                onChange({ amount: { type: "fixed", amount: Math.round(value) } }),
              )}
            {amount.type === "units" &&
              number(
                "units",
                "Hours or units per month",
                amount.units,
                (units) => onChange({ amount: { ...amount, units } }),
                { max: 1000, step: 1 },
              )}
            {amount.type === "workdays" &&
              number(
                "hours",
                "Hours per working day",
                amount.hours,
                (hours) => onChange({ amount: { ...amount, hours } }),
                { max: 24, step: 1 },
              )}
            {amount.type !== "fixed" &&
              number(
                "rate",
                "Rate",
                amount.rate,
                (rate) => onChange({ amount: { ...amount, rate: Math.round(rate) } }),
                { step: 100 },
              )}
            {number("day", "Usual day of the month", item.day, (day) => onChange({ day }), {
              min: 1,
              max: 31,
              step: 1,
            })}
            {!isBill && (
              <>
                {number(
                  "added",
                  "Consumption tax added (%)",
                  item.taxAdded,
                  (taxAdded) => onChange({ taxAdded: taxAdded || undefined }),
                  { max: 100, step: 1 },
                )}
                {number(
                  "withheld",
                  "Tax withheld (%)",
                  item.taxWithheld,
                  (taxWithheld) => onChange({ taxWithheld: taxWithheld || undefined }),
                  { max: 100, step: 1 },
                )}
              </>
            )}
            <FormField label="First month" htmlFor={`${id}-from`}>
              <MonthSelect
                id={`${id}-from`}
                value={item.from}
                start={month}
                emptyLabel="Already running"
                disabled={disabled}
                onChange={(from) => onChange({ from })}
              />
            </FormField>
            <FormField label="Last month" htmlFor={`${id}-until`}>
              <MonthSelect
                id={`${id}-until`}
                value={item.until}
                start={month}
                emptyLabel="No end"
                disabled={disabled}
                onChange={(until) => onChange({ until })}
              />
            </FormField>
            {!(isBill && item.kind === "allowance") && (
              <FormField
                label="Text in the bank entry"
                htmlFor={`${id}-match`}
                description="Part of the description or category in Money Forward. When an entry with this text arrives, it replaces the expected amount. Separate alternatives with commas. Without it, an entry within 25% of the amount counts."
                className="sm:col-span-2"
              >
                <Input
                  id={`${id}-match`}
                  value={item.match ?? ""}
                  maxLength={80}
                  disabled={disabled}
                  onChange={(event) => onChange({ match: event.target.value || undefined })}
                />
              </FormField>
            )}
            <fieldset className="space-y-2 sm:col-span-2">
              <legend className="text-sm text-muted-foreground">
                Different amount in single months
              </legend>
              {Object.entries(months)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([key, value]) => (
                  <div key={key} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2">
                    <MonthSelect
                      aria-label="Month"
                      value={key}
                      start={month}
                      disabled={disabled}
                      onChange={(next) => next && !(next in months) && setMonthKey(key, next)}
                    />
                    <NumberField
                      aria-label={`Amount in ${formatMonth(key)}`}
                      value={value}
                      min={0}
                      max={MAX_SAVINGS_AMOUNT}
                      step={1000}
                      disabled={disabled}
                      onValueChange={(next) =>
                        setMonths({ ...months, [key]: Math.round(next ?? 0) })
                      }
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove ${formatMonth(key)}`}
                      disabled={disabled}
                      onClick={() => {
                        const { [key]: _removed, ...rest } = months;
                        setMonths(rest);
                      }}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() => {
                  const next = nextMonth();
                  setMonths({ ...months, [next]: getExpectedAmount(item, next) });
                }}
              >
                <Plus aria-hidden="true" />
                Add month
              </Button>
            </fieldset>
            <div className="sm:col-span-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={disabled}
                onClick={onRemove}
              >
                <Trash2 aria-hidden="true" />
                Delete {item.name || "this entry"}
              </Button>
            </div>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </li>
  );
}

interface Draft {
  income: IncomeRule[];
  bills: Bill[];
  balance: BalanceRule;
}

interface SavingsPlanEditorProps extends Draft {
  revision: number;
  month: string;
}

export function SavingsPlanEditor({
  income,
  bills,
  balance,
  revision,
  month,
}: SavingsPlanEditorProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [draft, setDraft] = useState<Draft>({ income, bills, balance });
  const { save, isPending, error, clearError } = useSavingsChange(revision);
  const isDirty = JSON.stringify(draft) !== JSON.stringify({ income, bills, balance });
  const isComplete = [...draft.income, ...draft.bills].every(({ name }) => name.trim() !== "");

  function handleOpenChange(next: boolean) {
    if (!next && isPending) return;
    if (!next && isDirty) {
      setConfirmDiscard(true);
      return;
    }
    if (next) {
      setDraft({ income, bills, balance });
      clearError();
    }
    setOpen(next);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save(draft, "Income and bills saved", () => setOpen(false));
  }

  const list = (key: "income" | "bills", addLabel: string, blank: () => Item) => (
    <>
      <ul className="divide-y" aria-label={key === "income" ? "Income" : "Bills"}>
        {draft[key].map((item) => (
          <ItemEditor
            key={item.id}
            item={item}
            month={month}
            disabled={isPending}
            onChange={(values) =>
              setDraft((current) => ({
                ...current,
                [key]: current[key].map((other) =>
                  other.id === item.id ? { ...other, ...values } : other,
                ),
              }))
            }
            onRemove={() =>
              setDraft((current) => ({
                ...current,
                [key]: current[key].filter((other) => other.id !== item.id),
              }))
            }
          />
        ))}
      </ul>
      <Button
        type="button"
        variant="outline"
        className="mt-3"
        disabled={isPending}
        onClick={() => setDraft((current) => ({ ...current, [key]: [...current[key], blank()] }))}
      >
        <Plus aria-hidden="true" />
        {addLabel}
      </Button>
    </>
  );
  const balanceField = (key: "keep" | "floor", label: string, description: string) => (
    <FormField label={label} htmlFor={`${id}-${key}`} description={description}>
      <NumberField
        id={`${id}-${key}`}
        value={draft.balance[key] ?? null}
        min={0}
        max={MAX_SAVINGS_AMOUNT}
        step={10000}
        disabled={isPending}
        onValueChange={(value) =>
          setDraft((current) => ({
            ...current,
            balance: { ...current.balance, [key]: value === null ? undefined : Math.round(value) },
          }))
        }
      />
    </FormField>
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger>
        <Button type="button" variant="outline">
          <SlidersHorizontal aria-hidden="true" />
          Income &amp; bills
        </Button>
      </DialogTrigger>
      <DialogContent className="flex h-[85dvh] w-[calc(100%-2rem)] max-w-2xl flex-col p-0">
        <div className="flex items-start justify-between gap-3 border-b px-6 py-4">
          <div>
            <DialogTitle>Income &amp; bills</DialogTitle>
            <DialogDescription className="mt-1">
              What to expect each month until the real entry arrives.
            </DialogDescription>
          </div>
          <DialogCloseButton />
        </div>
        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <Tabs defaultValue="income" className="flex min-h-0 flex-1 flex-col space-y-0 px-6 pt-4">
            <TabsList className="self-start">
              <TabsTrigger value="income">Income</TabsTrigger>
              <TabsTrigger value="bills">Bills &amp; cards</TabsTrigger>
              <TabsTrigger value="balance">Bank balance</TabsTrigger>
            </TabsList>
            <TabsContent value="income" className="-mr-3 min-h-0 flex-1 overflow-y-auto pr-3 py-2">
              {list("income", "Add income", () => ({
                id: createId(),
                name: "",
                day: 25,
                amount: EMPTY_AMOUNT.fixed,
              }))}
            </TabsContent>
            <TabsContent value="bills" className="-mr-3 min-h-0 flex-1 overflow-y-auto pr-3 py-2">
              {list("bills", "Add bill", () => ({
                id: createId(),
                name: "",
                day: 27,
                kind: "bill",
                amount: EMPTY_AMOUNT.fixed,
              }))}
            </TabsContent>
            <TabsContent value="balance" className="-mr-3 min-h-0 flex-1 overflow-y-auto pr-3 py-4">
              <div className="grid gap-4 sm:grid-cols-2">
                {balanceField(
                  "keep",
                  "Balance to show in the bank",
                  "You are warned when a payment would take all your bank accounts together below this.",
                )}
                <FormField label="Until" htmlFor={`${id}-until`}>
                  <Input
                    id={`${id}-until`}
                    type="date"
                    value={draft.balance.until ?? ""}
                    disabled={isPending}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        balance: { ...current.balance, until: event.target.value || undefined },
                      }))
                    }
                  />
                </FormField>
                {balanceField(
                  "floor",
                  "Never go below",
                  "A smaller cushion that always applies, also after the date.",
                )}
              </div>
            </TabsContent>
          </Tabs>
          <div className="flex items-center justify-between gap-3 border-t px-6 py-4">
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
            <Button type="submit" disabled={isPending || !isDirty || !isComplete}>
              {isPending ? "Saving…" : "Save"}
            </Button>
          </div>
        </form>
      </DialogContent>
      <AlertDialog
        open={confirmDiscard}
        onOpenChange={setConfirmDiscard}
        title="Discard changes?"
        description="Your changes to income and bills have not been saved."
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
