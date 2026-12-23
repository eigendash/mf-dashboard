import { ArrowDownToLine, ArrowUpFromLine, Wallet } from "lucide-react";
import { formatCurrency, formatDateShort } from "../../lib/format";
import type { MonthEntry, MonthPlan } from "../../lib/savings";
import { AmountDisplay } from "../ui/amount-display";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../ui/collapsible";

function EntryGroup({ title, entries }: { title: string; entries: MonthEntry[] }) {
  if (entries.length === 0) return null;
  return (
    <section>
      <h3 className="pt-3 text-xs font-semibold text-muted-foreground">{title}</h3>
      <ul className="divide-y">
        {entries.map((entry) => (
          <li key={entry.id} className="flex items-center gap-3 py-2 text-sm">
            <span className="w-12 shrink-0 text-muted-foreground tabular-nums">
              {formatDateShort(entry.date)}
            </span>
            <span className="min-w-0 flex-1 truncate" title={entry.name}>
              {entry.name}
            </span>
            <span className="shrink-0 tabular-nums">{formatCurrency(entry.amount)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function EntryList({ entries, done }: { entries: MonthEntry[]; done: string }) {
  if (entries.length === 0) return <p className="text-sm text-muted-foreground">Nothing yet</p>;
  return (
    <Collapsible>
      <CollapsibleTrigger className="text-sm text-muted-foreground hover:text-foreground">
        {entries.length} {entries.length === 1 ? "entry" : "entries"}
      </CollapsibleTrigger>
      <CollapsibleContent>
        <EntryGroup title={done} entries={entries.filter(({ status }) => status === "actual")} />
        <EntryGroup
          title="Expected"
          entries={entries.filter(({ status, isDetected }) => status === "expected" && !isDetected)}
        />
        <EntryGroup
          title="Expected, from past months"
          entries={entries.filter(({ isDetected }) => isDetected)}
        />
      </CollapsibleContent>
    </Collapsible>
  );
}

interface SavingsSummaryProps {
  plan: MonthPlan;
  assigned: number;
}

/** Income minus what goes out, and what that leaves to assign. */
export function SavingsSummary({ plan, assigned }: SavingsSummaryProps) {
  const { income, outgoing, incomeTotal, outgoingTotal, left, isBeyondForecast } = plan;
  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
      <Card>
        <CardHeader>
          <CardTitle icon={ArrowDownToLine}>Income</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          <p className="text-2xl font-semibold">
            {isBeyondForecast ? (
              "Not predicted"
            ) : (
              <AmountDisplay amount={incomeTotal} type="income" />
            )}
          </p>
          {!isBeyondForecast && <EntryList entries={income} done="Received" />}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle icon={ArrowUpFromLine}>
            {isBeyondForecast ? "Scheduled card payments" : "Going out"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          <p className="text-2xl font-semibold">
            <AmountDisplay amount={outgoingTotal} type="expense" />
          </p>
          <EntryList entries={outgoing} done="Paid" />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle icon={Wallet}>
            {left < 0 && !isBeyondForecast ? "Short this month" : "Left to assign"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          <p className="text-2xl font-semibold">
            {isBeyondForecast ? "Not known yet" : <AmountDisplay amount={left} type="balance" />}
          </p>
          {assigned > 0 && (
            <p className="text-sm text-muted-foreground tabular-nums">
              {formatCurrency(assigned)} assigned to goals
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
