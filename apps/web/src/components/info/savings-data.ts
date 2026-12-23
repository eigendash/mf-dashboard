import { shiftYearMonthKey } from "@mf-dashboard/date-utils";
import { getAccountsWithAssets } from "@mf-dashboard/db/queries/account";
import { getHoldingsWithLatestValues } from "@mf-dashboard/db/queries/holding";
import { getTransactions } from "@mf-dashboard/db/queries/transaction";
import { dateInMonth, getLastForecastMonth, type Movement } from "../../lib/savings";
import { getBankMovements } from "../../lib/savings-movements";
import { getBankCashFlowForecastViews } from "./bank-cashflow-forecast";
import {
  generateBankForecastCandidates,
  projectRecurringCandidatesThroughDate,
} from "./bank-cashflow-forecast-candidates";

/** Recurring payments expected after the current month, from the bank entries so far. */
export function detectRecurring(movements: readonly Movement[], today: string): Movement[] {
  const nextMonth = shiftYearMonthKey(today.slice(0, 7), 1);
  const candidates = generateBankForecastCandidates(
    movements.map((item) => ({
      id: item.id,
      accountId: 0,
      transferTargetAccountId: null,
      date: item.date,
      amount: item.amount,
      type: item.direction === "in" ? ("income" as const) : ("expense" as const),
      description: item.label,
      category: item.category,
      subCategory: item.subCategory,
      isTransfer: false,
      isExcludedFromCalculation: false,
    })),
    nextMonth,
  );
  return projectRecurringCandidatesThroughDate(
    candidates,
    dateInMonth(getLastForecastMonth(today), 31),
  )
    .filter(({ predictedDate }) => predictedDate >= `${nextMonth}-01`)
    .map((candidate, index) => ({
      id: `recurring-${index}`,
      date: candidate.predictedDate,
      amount: candidate.predictedAmount,
      direction: candidate.type === "income" ? "in" : "out",
      label: candidate.description ?? "Recurring payment",
      category: null,
      subCategory: null,
      isCard: candidate.classification === "card",
    }));
}

export async function getSavingsData(today: string, groupId?: string) {
  const [accounts, transactions, holdings, forecasts] = await Promise.all([
    getAccountsWithAssets(groupId),
    getTransactions({ groupId, includeTransferTargetAccounts: true }),
    getHoldingsWithLatestValues(groupId),
    getBankCashFlowForecastViews(groupId),
  ]);
  const movements = getBankMovements(transactions, accounts);
  // The Cash Flow page already forecasts the rest of this month, with card balances and own events.
  const thisMonth = forecasts.flatMap(({ days }) =>
    days.flatMap(({ events }) =>
      events
        .filter(({ status }) => status === "forecast")
        .map((event): Movement => ({
          id: event.id,
          date: event.date,
          amount: event.amount,
          direction: event.direction === "income" ? "in" : "out",
          label: event.description ?? "Recurring payment",
          category: null,
          subCategory: null,
          isCard: event.classification === "card",
        })),
    ),
  );
  return {
    movements,
    detected: [...thisMonth, ...detectRecurring(movements, today)],
    bankBalance: accounts
      .filter(({ categoryName }) => categoryName === "銀行")
      .reduce((sum, { totalAssets }) => sum + totalAssets, 0),
    cardDebt: holdings
      .filter(
        ({ type, liabilityCategory }) =>
          type === "liability" && liabilityCategory === "クレジットカード利用残高",
      )
      .reduce((sum, { amount }) => sum + (amount ?? 0), 0),
  };
}
