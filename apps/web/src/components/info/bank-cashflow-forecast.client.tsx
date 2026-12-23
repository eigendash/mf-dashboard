"use client";

import type {
  BankCashFlowStatus,
  CalculatedBankCashFlowEvent,
} from "@mf-dashboard/analytics/bank-balance-forecast";
import type { RecurringCandidateClassification } from "@mf-dashboard/analytics/recurring-candidates";
import type { BankForecastManualEvent } from "@mf-dashboard/db/queries/bank-forecast-manual-event";
import { CircleHelp, EyeOff, Landmark } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { withBasePath } from "../../lib/base-path";
import { formatCurrency, formatDate, formatDateShort } from "../../lib/format";
import { displayLabel } from "../../lib/i18n-labels";
import { cn } from "../../lib/utils";
import { AmountDisplay } from "../ui/amount-display";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card, CardButton, CardContent, CardHeader, CardTitle } from "../ui/card";
import {
  Dialog,
  DialogCloseButton,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { LOW_BALANCE_THRESHOLD } from "./account-notifications-data";
import {
  BANK_FORECAST_ANCHOR_CHANGE_EVENT,
  getBankForecastAnchorId,
} from "./bank-cashflow-forecast-anchor";
import type { BankCashFlowForecastView } from "./bank-cashflow-forecast-data";
import { BankForecastManualEventsClient } from "./bank-forecast-manual-events.client";

interface BankCashFlowForecastClientProps {
  forecasts: BankCashFlowForecastView[];
  accounts?: Array<{ id: number; name: string }>;
  manualEvents?: BankForecastManualEvent[];
  manualEventMinDate?: string;
  groupId?: string;
  allowForecastChanges?: boolean;
}

const statusDetails: Record<
  BankCashFlowStatus,
  { label: string; variant: "success" | "secondary" }
> = {
  actual: { label: "Actual", variant: "success" },
  forecast: { label: "Forecast", variant: "secondary" },
};

const amountSourceDetails = {
  scheduled_withdrawal: { label: "Scheduled", variant: "default" },
  liability: { label: "Balance-based", variant: "warning" },
  manual: { label: "Manual", variant: "secondary" },
} as const;

const classificationLabels: Record<RecurringCandidateClassification, string> = {
  card: "Card payment",
  rent: "Rent",
  loan: "Loan",
  salary: "Salary",
  executive_compensation: "Executive compensation",
  tax: "Tax",
  other: "Recurring deposit/withdrawal",
};

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function getRecurrencePrefix(intervalMonths: number | undefined): string {
  if (intervalMonths === 2) return "bimonthly ";
  if (intervalMonths === 3) return "quarterly ";
  return "";
}

function getEvidenceText(event: CalculatedBankCashFlowEvent): string {
  if (event.status === "actual") return "Actual data from Money Forward";
  if (event.amountSource === "manual") return "Manually entered scheduled transaction";

  const classification = classificationLabels[event.classification ?? "other"];
  const evidence = event.evidence;
  if (event.amountSource === "scheduled_withdrawal") {
    return evidence
      ? `Scheduled withdrawal amount from Money Forward (date estimated from the past ${evidence.occurrenceCount} occurrences)`
      : "Scheduled withdrawal amount from Money Forward";
  }
  if (event.amountSource === "liability") {
    return evidence
      ? `Based on the card balance in Money Forward (date estimated from the past ${evidence.occurrenceCount} occurrences)`
      : "Based on the card balance in Money Forward";
  }
  if (!evidence) return `Estimated as ${classification.toLowerCase()}`;

  const amountRange =
    evidence.amountRange.min === evidence.amountRange.max
      ? formatCurrency(evidence.amountRange.min)
      : `${formatCurrency(evidence.amountRange.min)} - ${formatCurrency(evidence.amountRange.max)}`;
  const dateRange =
    evidence.dateRange.from === evidence.dateRange.to
      ? formatDateShort(evidence.dateRange.from)
      : `${formatDateShort(evidence.dateRange.from)} - ${formatDateShort(evidence.dateRange.to)}`;
  const recurrencePrefix = getRecurrencePrefix(event.recurrenceIntervalMonths);
  return `Estimated from ${evidence.occurrenceCount} past ${recurrencePrefix}${classification.toLowerCase()} occurrences (${dateRange}, ${amountRange})`;
}

function ForecastEvent({
  event,
  groupId,
  allowForecastChanges,
  onDismissed,
}: {
  event: CalculatedBankCashFlowEvent;
  groupId?: string;
  allowForecastChanges: boolean;
  onDismissed: () => void;
}) {
  const [error, setError] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isPending, startTransition] = useTransition();
  const status = event.amountSource
    ? amountSourceDetails[event.amountSource]
    : statusDetails[event.status];
  const signedAmount = event.direction === "income" ? event.amount : -event.amount;
  const dismissal =
    allowForecastChanges &&
    event.status === "forecast" &&
    !event.amountSource &&
    typeof event.accountId === "number" &&
    event.recurringIdentity &&
    event.evidence
      ? {
          accountId: event.accountId,
          direction: event.direction,
          recurringIdentity: event.recurringIdentity,
          dismissedThroughDate: event.evidence.dateRange.to,
        }
      : null;

  function dismissForecast() {
    if (!dismissal) return;
    setError(false);
    startTransition(async () => {
      try {
        const response = await fetch(withBasePath("/api/bank-forecast/dismiss"), {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ ...dismissal, groupId }),
        });
        if (!response.ok) {
          setError(true);
          return;
        }
      } catch {
        setError(true);
        return;
      }
      setIsConfirming(false);
      onDismissed();
    });
  }

  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 border-t py-3 first:border-t-0">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Badge variant={status.variant}>{status.label}</Badge>
        <span className="font-medium">{event.description || "Transaction"}</span>
      </div>
      <div className="text-right">
        <AmountDisplay
          amount={signedAmount}
          type={event.status === "actual" ? event.direction : "balance"}
          showSign
          weight="semibold"
        />
      </div>
      <div className="col-span-2 flex items-start justify-between gap-3">
        <p className="text-xs leading-relaxed text-muted-foreground">{getEvidenceText(event)}</p>
        {dismissal && !isConfirming ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-auto shrink-0 px-2 py-1 text-muted-foreground"
            disabled={isPending}
            onClick={() => setIsConfirming(true)}
          >
            <EyeOff aria-hidden="true" />
            Exclude from forecast
          </Button>
        ) : null}
      </div>
      {isConfirming ? (
        <fieldset
          aria-label="Confirm forecast exclusion"
          className="col-span-2 rounded-md border bg-muted/50 p-3"
        >
          <p className="text-sm font-medium">Are you sure you want to exclude this forecast?</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            If a transaction with the same name is detected again, it will automatically return to
            the forecast.
          </p>
          <div className="mt-3 flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isPending}
              onClick={() => setIsConfirming(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={isPending}
              onClick={dismissForecast}
            >
              {isPending ? "Excluding" : "Exclude"}
            </Button>
          </div>
        </fieldset>
      ) : null}
      {error ? (
        <p className="col-span-2 text-xs text-destructive">Could not exclude the forecast.</p>
      ) : null}
    </li>
  );
}

function getEventCount(forecast: BankCashFlowForecastView): number {
  return forecast.days.reduce((count, day) => count + day.events.length, 0);
}

/** Plain unless it is low enough to act on, which the low balance alert also uses. */
function BankBalance({ amount }: { amount: number }) {
  return (
    <AmountDisplay
      amount={amount}
      weight="semibold"
      className={amount <= LOW_BALANCE_THRESHOLD ? "text-balance-negative" : undefined}
    />
  );
}

function BalanceSummary({
  forecast,
  className,
}: {
  forecast: BankCashFlowForecastView;
  className?: string;
}) {
  return (
    <span
      className={cn("grid shrink-0 grid-cols-2 gap-x-4 gap-y-1 text-right sm:gap-x-6", className)}
    >
      <span className="text-xs text-muted-foreground">Current balance</span>
      <span className="text-xs text-muted-foreground">Projected end-of-month balance</span>
      <BankBalance amount={forecast.currentBalance} />
      <BankBalance amount={forecast.forecastEndBalance} />
    </span>
  );
}

function BankForecastCard({
  forecast,
  groupId,
  allowForecastChanges,
  onForecastDismissed,
}: {
  forecast: BankCashFlowForecastView;
  groupId?: string;
  allowForecastChanges: boolean;
  onForecastDismissed: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const accountName = displayLabel(forecast.accountName);
  const anchorId = getBankForecastAnchorId(forecast.accountId);
  const eventCount = getEventCount(forecast);
  const formatForecastDate =
    forecast.monthStartDate.slice(0, 4) === forecast.forecastEndDate.slice(0, 4)
      ? formatDateShort
      : formatDate;

  useEffect(() => {
    const syncOpenStateWithHash = () => setIsOpen(window.location.hash === `#${anchorId}`);
    syncOpenStateWithHash();
    window.addEventListener("hashchange", syncOpenStateWithHash);
    window.addEventListener(BANK_FORECAST_ANCHOR_CHANGE_EVENT, syncOpenStateWithHash);
    return () => {
      window.removeEventListener("hashchange", syncOpenStateWithHash);
      window.removeEventListener(BANK_FORECAST_ANCHOR_CHANGE_EVENT, syncOpenStateWithHash);
    };
  }, [anchorId]);

  function handleOpenChange(open: boolean) {
    setIsOpen(open);
    if (!open && window.location.hash === `#${anchorId}`) {
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
    }
  }

  const summary = (
    <span className="flex items-start justify-between gap-4">
      <span className="min-w-0">
        <span className="block font-semibold">{accountName}</span>
        <span className="mt-1 block text-xs text-muted-foreground">
          As of {formatDateShort(forecast.forecastBoundaryDate)} ({eventCount} events)
        </span>
      </span>
      <BalanceSummary forecast={forecast} />
    </span>
  );

  if (eventCount === 0 && !isOpen) {
    return (
      <Card id={anchorId} className="scroll-mt-20 p-4">
        {summary}
      </Card>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger>
        <CardButton
          id={anchorId}
          aria-label={`Open transaction details for ${accountName}`}
          className="scroll-mt-20 p-4"
        >
          {summary}
        </CardButton>
      </DialogTrigger>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-4xl flex-col overflow-hidden p-0">
        <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-3 border-b px-6 py-4 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:gap-4">
          <div className="min-w-0">
            <DialogTitle>{accountName} transaction details</DialogTitle>
            <DialogDescription>
              Actuals and forecast from {formatForecastDate(forecast.monthStartDate)} through{" "}
              {formatForecastDate(forecast.forecastEndDate)}
            </DialogDescription>
          </div>
          <BalanceSummary
            forecast={forecast}
            className="col-span-2 row-start-2 justify-self-end sm:col-span-1 sm:col-start-2 sm:row-start-1"
          />
          <DialogCloseButton
            ariaLabel="Close details"
            className="col-start-2 row-start-1 sm:col-start-3"
          />
        </div>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-4">
          {eventCount === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No transactions to display.
            </p>
          ) : null}
          {forecast.days.map((day) => (
            <section key={day.date}>
              <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-md bg-muted/50 px-3 py-2">
                <h3 className="text-sm font-semibold">{formatForecastDate(day.date)}</h3>
                <span className="text-xs text-muted-foreground">
                  Closing balance: <BankBalance amount={day.closingBalance} />
                </span>
              </div>
              <ul className="px-3">
                {day.events.map((event) => (
                  <ForecastEvent
                    key={event.id}
                    event={event}
                    groupId={groupId}
                    allowForecastChanges={allowForecastChanges}
                    onDismissed={onForecastDismissed}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function BankCashFlowForecastClient({
  forecasts,
  accounts,
  manualEvents = [],
  manualEventMinDate,
  groupId,
  allowForecastChanges = true,
}: BankCashFlowForecastClientProps) {
  const router = useRouter();
  const firstForecast = forecasts[0];
  const minDate = manualEventMinDate ?? firstForecast?.forecastBoundaryDate;
  if (!minDate) return null;

  const month = Number((firstForecast?.monthStartDate ?? minDate).slice(5, 7));
  const monthName = MONTH_NAMES[month - 1] ?? String(month);
  const accountOptions =
    accounts ??
    forecasts.map(({ accountId, accountName }) => ({
      id: Number(accountId),
      name: displayLabel(accountName),
    }));
  if (accountOptions.length === 0) return null;
  const sortedForecasts = [...forecasts].sort(
    (left, right) =>
      getEventCount(right) - getEventCount(left) || right.currentBalance - left.currentBalance,
  );

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle icon={Landmark}>{monthName} Forecast by Bank</CardTitle>
          <Popover>
            <PopoverTrigger>
              <button
                type="button"
                className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                aria-label="How to read this view"
              >
                <CircleHelp className="h-5 w-5" aria-hidden="true" />
              </button>
            </PopoverTrigger>
            <PopoverContent
              ariaLabel="How to read this view"
              align="end"
              className="w-[min(calc(100vw-2rem),36rem)] space-y-3 text-sm"
            >
              <h2 className="font-semibold">How to read this view</h2>
              <dl className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <dt>
                    <Badge variant={statusDetails.actual.variant}>
                      {statusDetails.actual.label}
                    </Badge>
                  </dt>
                  <dd className="text-xs leading-relaxed text-muted-foreground">
                    Deposits and withdrawals already retrieved from Money Forward.
                  </dd>
                </div>
                <div className="space-y-1">
                  <dt>
                    <Badge variant={statusDetails.forecast.variant}>
                      {statusDetails.forecast.label}
                    </Badge>
                  </dt>
                  <dd className="text-xs leading-relaxed text-muted-foreground">
                    Date and amount are estimated from past recurring deposits and withdrawals.
                  </dd>
                </div>
                <div className="space-y-1">
                  <dt>
                    <Badge variant={amountSourceDetails.scheduled_withdrawal.variant}>
                      {amountSourceDetails.scheduled_withdrawal.label}
                    </Badge>
                  </dt>
                  <dd className="text-xs leading-relaxed text-muted-foreground">
                    Confirmed scheduled withdrawal amount from Money Forward.
                  </dd>
                </div>
                <div className="space-y-1">
                  <dt>
                    <Badge variant={amountSourceDetails.liability.variant}>
                      {amountSourceDetails.liability.label}
                    </Badge>
                  </dt>
                  <dd className="text-xs leading-relaxed text-muted-foreground">
                    The scheduled withdrawal amount is not yet set, so the card balance is used as a
                    reference.
                  </dd>
                </div>
                <div className="space-y-1">
                  <dt>
                    <Badge variant={amountSourceDetails.manual.variant}>
                      {amountSourceDetails.manual.label}
                    </Badge>
                  </dt>
                  <dd className="text-xs leading-relaxed text-muted-foreground">
                    Future deposits and withdrawals you have registered.
                  </dd>
                </div>
              </dl>
              <p className="border-t pt-3 text-xs leading-relaxed text-muted-foreground">
                Shows actuals and forecast through the end of this month. Manual entries for future
                months are reflected in the forecast once that month arrives. One-off transactions
                whose recurrence cannot be determined are not reflected unless entered manually, and
                future balances are not guaranteed. Viewing past months and switching to an
                arbitrary month are not supported.
              </p>
            </PopoverContent>
          </Popover>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 lg:grid-cols-2">
          {forecasts.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground lg:col-span-2">
              The latest account balance required for the balance forecast is not available.
            </p>
          ) : null}
          {sortedForecasts.map((forecast) => (
            <BankForecastCard
              key={forecast.accountId}
              forecast={forecast}
              groupId={groupId}
              allowForecastChanges={allowForecastChanges}
              onForecastDismissed={() => router.refresh()}
            />
          ))}
        </div>
        <BankForecastManualEventsClient
          accounts={accountOptions}
          events={manualEvents}
          minDate={minDate}
          groupId={groupId}
          allowEditing={allowForecastChanges}
          onChanged={() => router.refresh()}
        />
      </CardContent>
    </Card>
  );
}
