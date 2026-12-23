import {
  formatJstDateTimeForDisplay,
  parseIsoDateKey,
  parseYearMonthKey,
} from "@mf-dashboard/date-utils";

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function formatCurrency(amount: number, showPlusSign = false): string {
  const sign = amount < 0 ? "-" : showPlusSign && amount > 0 ? "+" : "";
  return `${sign}¥${Math.abs(amount).toLocaleString("en-US")}`;
}

export function formatCompactCurrency(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  const trim = (n: number) => Number(n.toFixed(1)).toLocaleString("en-US");
  if (abs < 1_000) return `${sign}¥${Math.round(abs)}`;
  if (abs < 1_000_000) return `${sign}¥${trim(abs / 1_000)}K`;
  if (abs < 1_000_000_000) return `${sign}¥${trim(abs / 1_000_000)}M`;
  return `${sign}¥${trim(abs / 1_000_000_000)}B`;
}

export function formatNumber(num: number): string {
  return new Intl.NumberFormat("en-US").format(num);
}

export function formatPercent(value: number, decimals: number = 1): string {
  const sign = value < 0 ? "-" : "";
  return `${sign}${Math.abs(value).toFixed(decimals)}%`;
}

export function formatDate(dateStr: string): string {
  const { year, month, day } = parseIsoDateKey(dateStr);
  return `${MONTH_NAMES[month - 1]} ${day}, ${year}`;
}

export function formatMonth(monthStr: string): string {
  const { year, month } = parseYearMonthKey(monthStr);
  return `${MONTH_NAMES[month - 1]} ${year}`;
}

export function getShortMonth(monthStr: string): string {
  const { month } = parseYearMonthKey(monthStr);
  return MONTH_NAMES[month - 1];
}

export function formatDateShort(dateStr: string): string {
  const { month, day } = parseIsoDateKey(dateStr);
  return `${MONTH_NAMES[month - 1]} ${day}`;
}

/** Turns "2026/12/23 11:33" or "12/23 11:33" into "Dec 23, 2026, 11:33" or "Dec 23, 11:33". */
function nameMonth(display: string): string {
  return display.replace(
    /^(?:(\d{4})\/)?(\d{1,2})\/(\d{1,2}) /,
    (_, year: string | undefined, month: string, day: string) =>
      `${MONTH_NAMES[Number(month) - 1]} ${Number(day)}, ${year ? `${year}, ` : ""}`,
  );
}

export function formatDateTime(dateStr: string): string {
  return nameMonth(
    formatJstDateTimeForDisplay(new Date(dateStr), { includeYear: false, includeSeconds: false }),
  );
}

export function formatTime(dateStr: string): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Asia/Tokyo",
  }).format(new Date(dateStr));
}

export function formatElapsedTime(
  startedAt: string,
  finishedAt: string | null,
  now = Date.now(),
): string | null {
  const startTime = new Date(startedAt).getTime();
  const endTime = finishedAt ? new Date(finishedAt).getTime() : now;
  if (!Number.isFinite(startTime) || !Number.isFinite(endTime)) return null;

  const totalSeconds = Math.max(0, Math.floor((endTime - startTime) / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function formatLastUpdated(lastUpdated: string | null, includeYear = false): string | null {
  if (!lastUpdated) return null;

  const localDateTime = lastUpdated.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::\d{2})?$/);
  if (localDateTime) {
    const [, year, month, day, hours, minutes] = localDateTime;
    return nameMonth(`${includeYear ? `${year}/` : ""}${month}/${day} ${hours}:${minutes}`);
  }

  const date = new Date(lastUpdated);
  if (Number.isNaN(date.getTime())) return null;

  return nameMonth(formatJstDateTimeForDisplay(date, { includeYear, includeSeconds: false }));
}
