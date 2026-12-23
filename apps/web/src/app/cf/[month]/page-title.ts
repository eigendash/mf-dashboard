import { formatMonth } from "../../../lib/format";

const fallbackMonthParam = "_";

export function formatCashFlowPageTitle(month: string, base = "Cash Flow"): string {
  if (month === fallbackMonthParam) {
    return base;
  }

  return `${base} - ${formatMonth(month)}`;
}
