"use client";

import { Meter } from "@base-ui/react/meter";
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  CircleDashed,
  Clock,
  HandCoins,
  MoreHorizontal,
  Pause,
  Pencil,
  Play,
  Plus,
  Receipt,
  TrendingDown,
  WandSparkles,
  type LucideIcon,
} from "lucide-react";
import { useId, useState } from "react";
import { formatCurrency, formatDate, formatMonth } from "../../lib/format";
import {
  MAX_SAVINGS_AMOUNT,
  isNisa,
  suggestAssignments,
  type Assignment,
  type Goal,
  type GoalStatus,
  type GoalView,
  type Withdrawal,
} from "../../lib/savings";
import { cn } from "../../lib/utils";
import { Button } from "../ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Checkbox } from "../ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../ui/collapsible";
import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator } from "../ui/dropdown-menu";
import { NumberField } from "../ui/number-field";
import { SavingsGoalDialog } from "./savings-goal-dialog.client";
import { SavingsSpendingDialog } from "./savings-spending-dialog.client";
import { createId, useSavingsChange } from "./use-savings-change";

const STATUS: Record<GoalStatus, { icon: LucideIcon; label: string; text: string }> = {
  reached: { icon: CheckCircle2, label: "Reached", text: "text-balance-positive" },
  "on-track": { icon: CheckCircle2, label: "On track", text: "text-balance-positive" },
  behind: { icon: TrendingDown, label: "Behind", text: "text-warning-foreground" },
  late: { icon: Clock, label: "Date passed", text: "text-warning-foreground" },
  "not-started": { icon: Clock, label: "Not started", text: "text-muted-foreground" },
  paused: { icon: Pause, label: "Paused", text: "text-muted-foreground" },
  "no-target": { icon: CircleDashed, label: "No target yet", text: "text-muted-foreground" },
};

function describe(goal: GoalView, month: string): string {
  if (goal.status === "no-target") return "";
  if (goal.status === "not-started" && goal.from) return `Starts ${formatMonth(goal.from)}`;
  const parts: string[] = [];
  if (goal.needed) parts.push(`${formatCurrency(goal.needed)} needed this month`);
  if (goal.date) parts.push(`by ${formatDate(goal.date)}`);
  else if (isNisa(goal.kind)) parts.push(`${month.slice(0, 4)} allowance`);
  return parts.join(", ");
}

function GoalProgress({ goal, month }: { goal: GoalView; month: string }) {
  const { saved, planned, target, spent, available } = goal;
  const notes = [
    planned > 0 && `${formatCurrency(planned)} planned`,
    spent > 0 && goal.kind === "purpose" && `${formatCurrency(available)} not spent yet`,
  ].filter(Boolean);
  return (
    <div className="space-y-1.5">
      <p className="text-sm tabular-nums">
        <span className="font-medium">{formatCurrency(saved)}</span>
        <span className="text-muted-foreground">
          {target === undefined ? " saved" : ` of ${formatCurrency(target)}`}
          {isNisa(goal.kind) && ` in ${month.slice(0, 4)}`}
        </span>
      </p>
      {target !== undefined && target > 0 && (
        <Meter.Root
          aria-label={`${goal.name} progress`}
          min={0}
          max={target}
          value={Math.min(Math.max(saved, 0), target)}
          getAriaValueText={() => `${formatCurrency(saved)} of ${formatCurrency(target)}`}
        >
          <Meter.Track className="relative h-2 overflow-hidden rounded-full bg-muted">
            <span
              aria-hidden="true"
              className="absolute inset-y-0 left-0 rounded-full bg-foreground/25"
              style={{ width: `${Math.min(((saved + planned) / target) * 100, 100)}%` }}
            />
            <Meter.Indicator className="relative h-full rounded-full bg-foreground/70" />
          </Meter.Track>
        </Meter.Root>
      )}
      {notes.length > 0 && (
        <p className="text-sm text-muted-foreground tabular-nums">{notes.join(", ")}</p>
      )}
    </div>
  );
}

type Open = { type: "edit"; goal: Goal; isNew: boolean } | { type: "spending"; id: string } | null;

interface SavingsGoalsProps {
  goals: GoalView[];
  /** The goals as stored, for saving. */
  storedGoals: Goal[];
  /** The stored amounts of the shown month. */
  assignments: Record<string, Assignment>;
  withdrawals: Withdrawal[];
  revision: number;
  month: string;
  today: string;
  left: number;
  /** False in months too far ahead to assign anything. */
  canAssign: boolean;
  canEdit: boolean;
}

export function SavingsGoals({
  goals,
  storedGoals,
  assignments,
  withdrawals,
  revision,
  month,
  today,
  left,
  canAssign,
  canEdit,
}: SavingsGoalsProps) {
  const id = useId();
  const [draft, setDraft] = useState<Record<string, Assignment>>({});
  const [open, setOpen] = useState<Open>(null);
  const { save, isPending, error, clearError } = useSavingsChange(revision);

  const active = goals.filter(({ archived }) => !archived);
  const archived = goals.filter((goal) => goal.archived);
  const valueOf = (goalId: string): Assignment =>
    draft[goalId] ?? assignments[goalId] ?? { amount: 0 };
  const sum = (amounts: number[]) => amounts.reduce((total, amount) => total + amount, 0);
  const assigned = sum(goals.map((goal) => valueOf(goal.id).amount));
  const savedTotal = sum(Object.values(assignments).map(({ amount }) => amount));
  const available = Math.max(left, 0);
  const remaining = available - assigned;
  const isDirty = Object.entries(draft).some(
    ([goalId, { amount, done = false }]) =>
      amount !== (assignments[goalId]?.amount ?? 0) ||
      done !== (assignments[goalId]?.done ?? false),
  );
  // Going over is refused, but lowering an amount that is already over is not.
  const isTooMuch = remaining < 0 && assigned > savedTotal;
  const disabled = isPending || !canEdit || !canAssign;

  const setAmount = (goalId: string, values: Partial<Assignment>) =>
    setDraft((current) => ({ ...current, [goalId]: { ...valueOf(goalId), ...values } }));

  function fillSuggested() {
    const amounts = suggestAssignments(active, left);
    setDraft((current) => ({
      ...current,
      ...Object.fromEntries(
        Object.entries(amounts).map(([goalId, amount]) => [goalId, { ...valueOf(goalId), amount }]),
      ),
    }));
  }

  function saveAssignments() {
    const next = Object.fromEntries(
      Object.entries({ ...assignments, ...draft })
        .filter(([, { amount }]) => amount > 0)
        .map(([goalId, { amount, done }]) => [goalId, done ? { amount, done } : { amount }]),
    );
    save({ assignments: { [month]: next } }, "Amounts saved", () => setDraft({}));
  }

  function saveGoal(goal: Goal, message: string) {
    const exists = storedGoals.some((item) => item.id === goal.id);
    save(
      {
        goals: exists
          ? storedGoals.map((item) => (item.id === goal.id ? goal : item))
          : [...storedGoals, goal],
      },
      message,
      () => setOpen(null),
    );
  }

  const stored = (goalId: string) => storedGoals.find((goal) => goal.id === goalId)!;

  function move(goalId: string, neighbourId: string) {
    const next = [...storedGoals];
    const from = next.findIndex((goal) => goal.id === goalId);
    const to = next.findIndex((goal) => goal.id === neighbourId);
    [next[from], next[to]] = [next[to], next[from]];
    save({ goals: next }, "Order saved");
  }

  function openDialog(next: Open) {
    clearError();
    setOpen(next);
  }

  const spendingGoal = open?.type === "spending" && goals.find((goal) => goal.id === open.id);

  return (
    <Card>
      <CardHeader
        action={
          canEdit && (
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                openDialog({
                  type: "edit",
                  isNew: true,
                  goal: { id: createId(), name: "", kind: "purpose" },
                })
              }
            >
              <Plus aria-hidden="true" />
              Add goal
            </Button>
          )
        }
      >
        <CardTitle icon={HandCoins}>Goals</CardTitle>
        <CardDescription className="mt-1.5">
          Filled from the top. Move the most important ones up.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {active.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No goals yet. Add one to start assigning money.
          </p>
        ) : (
          <ul className="divide-y" aria-label="Goals">
            {active.map((goal, index) => {
              const status = STATUS[goal.status];
              const { amount, done } = valueOf(goal.id);
              const doneId = `${id}-done-${goal.id}`;
              const description = describe(goal, month);
              return (
                <li
                  key={goal.id}
                  className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-3 py-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_11rem_auto]"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <h3 className="font-medium">{goal.name}</h3>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap",
                          status.text,
                        )}
                      >
                        <status.icon className="size-3.5 shrink-0" aria-hidden="true" />
                        {status.label}
                      </span>
                    </div>
                    {description && (
                      <p className="text-sm text-muted-foreground tabular-nums">{description}</p>
                    )}
                  </div>
                  <div className="order-last col-span-2 lg:order-none lg:col-span-1">
                    <GoalProgress goal={goal} month={month} />
                  </div>
                  <div className="order-last col-span-2 space-y-2 lg:order-none lg:col-span-1">
                    <NumberField
                      aria-label={`${goal.name} amount for ${formatMonth(month)}`}
                      value={amount}
                      min={0}
                      max={MAX_SAVINGS_AMOUNT}
                      step={1000}
                      onValueChange={(value) =>
                        setAmount(goal.id, { amount: Math.round(value ?? 0) })
                      }
                      disabled={disabled}
                    />
                    {isNisa(goal.kind) && amount > 0 && (
                      <div className="flex items-center gap-2">
                        <Checkbox
                          id={doneId}
                          checked={done ?? false}
                          onCheckedChange={(checked) => setAmount(goal.id, { done: checked })}
                          disabled={disabled}
                        />
                        <label htmlFor={doneId} className="text-sm">
                          Contributed
                        </label>
                      </div>
                    )}
                  </div>
                  {canEdit && (
                    <DropdownMenu
                      trigger={
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`${goal.name} actions`}
                          disabled={isPending}
                        >
                          <MoreHorizontal aria-hidden="true" />
                        </Button>
                      }
                    >
                      <DropdownMenuItem
                        icon={Pencil}
                        onClick={() =>
                          openDialog({ type: "edit", isNew: false, goal: stored(goal.id) })
                        }
                      >
                        Edit
                      </DropdownMenuItem>
                      {!isNisa(goal.kind) && (
                        <DropdownMenuItem
                          icon={Receipt}
                          onClick={() => openDialog({ type: "spending", id: goal.id })}
                        >
                          Record spending
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        icon={ArrowUp}
                        disabled={index === 0}
                        onClick={() => move(goal.id, active[index - 1].id)}
                      >
                        Move up
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        icon={ArrowDown}
                        disabled={index === active.length - 1}
                        onClick={() => move(goal.id, active[index + 1].id)}
                      >
                        Move down
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        icon={goal.paused ? Play : Pause}
                        onClick={() =>
                          saveGoal(
                            { ...stored(goal.id), paused: goal.paused ? undefined : true },
                            goal.paused ? "Goal resumed" : "Goal paused",
                          )
                        }
                      >
                        {goal.paused ? "Resume" : "Pause"}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        icon={Archive}
                        onClick={() =>
                          saveGoal({ ...stored(goal.id), archived: true }, "Goal archived")
                        }
                      >
                        Archive
                      </DropdownMenuItem>
                    </DropdownMenu>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {active.length > 0 && canEdit && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            <p className="text-sm tabular-nums" aria-live="polite">
              {!canAssign ? (
                <span className="text-muted-foreground">
                  Income is not predicted this far ahead, so there is nothing to assign yet.
                </span>
              ) : (
                <>
                  <span className={cn("font-semibold", remaining < 0 && "text-balance-negative")}>
                    {remaining < 0
                      ? `${formatCurrency(-remaining)} too much`
                      : `${formatCurrency(remaining)} still to assign`}
                  </span>
                  <span className="text-muted-foreground">
                    {" "}
                    of {formatCurrency(available)} left this month
                  </span>
                </>
              )}
            </p>
            {canAssign && (
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={fillSuggested}
                  disabled={isPending || available === 0}
                >
                  <WandSparkles aria-hidden="true" />
                  Fill suggested
                </Button>
                <Button
                  type="button"
                  onClick={saveAssignments}
                  disabled={isPending || !isDirty || isTooMuch}
                >
                  {isPending ? "Saving…" : "Save amounts"}
                </Button>
              </div>
            )}
          </div>
        )}
        {error && !open && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {error}
          </p>
        )}

        {archived.length > 0 && (
          <Collapsible className="mt-4 border-t pt-4">
            <CollapsibleTrigger className="text-sm text-muted-foreground hover:text-foreground">
              Archived ({archived.length})
            </CollapsibleTrigger>
            <CollapsibleContent>
              <ul className="mt-2 divide-y" aria-label="Archived goals">
                {archived.map((goal) => (
                  <li key={goal.id} className="flex items-center gap-3 py-2 text-sm">
                    <span className="min-w-0 flex-1 truncate">{goal.name}</span>
                    <span className="tabular-nums">{formatCurrency(goal.available)}</span>
                    {canEdit && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isPending}
                        onClick={() =>
                          saveGoal({ ...stored(goal.id), archived: undefined }, "Goal restored")
                        }
                      >
                        <ArchiveRestore aria-hidden="true" />
                        Restore
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            </CollapsibleContent>
          </Collapsible>
        )}
      </CardContent>

      {open?.type === "edit" && (
        <SavingsGoalDialog
          key={open.goal.id}
          goal={open.goal}
          isNew={open.isNew}
          month={month}
          isPending={isPending}
          error={error}
          onSave={(goal) => saveGoal(goal, "Goal saved")}
          onClose={() => setOpen(null)}
        />
      )}
      {spendingGoal && (
        <SavingsSpendingDialog
          goalName={spendingGoal.name}
          available={spendingGoal.available}
          withdrawals={withdrawals.filter(({ goalId }) => goalId === spendingGoal.id)}
          today={today}
          isPending={isPending}
          error={error}
          onAdd={(values) =>
            save(
              {
                withdrawals: [
                  ...withdrawals,
                  { ...values, id: createId(), goalId: spendingGoal.id },
                ],
              },
              "Spending recorded",
              () => setOpen(null),
            )
          }
          onRemove={(withdrawalId) =>
            save(
              { withdrawals: withdrawals.filter((item) => item.id !== withdrawalId) },
              "Spending removed",
            )
          }
          onClose={() => setOpen(null)}
        />
      )}
    </Card>
  );
}
