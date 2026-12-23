import { formatMonth } from "../../../lib/format";

const fallbackMonthParam = "_";

export function formatCashFlowPageTitle(month: string): string {
  if (month === fallbackMonthParam) {
    return "Cash Flow";
  }

  return `Cash Flow - ${formatMonth(month)}`;
}
