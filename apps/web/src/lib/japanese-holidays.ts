import {
  addDaysToIsoDateKey,
  formatIsoDateKey,
  getDayOfWeekIsoDateKey,
  getDaysInMonth,
  parseYearMonthKey,
} from "@mf-dashboard/date-utils";

const SUNDAY = 0;
const MONDAY = 1;
const SATURDAY = 6;

const FIXED_HOLIDAYS = [
  [1, 1],
  [2, 11],
  [2, 23],
  [4, 29],
  [5, 3],
  [5, 4],
  [5, 5],
  [8, 11],
  [11, 3],
  [11, 23],
] as const;

/** Month and which Monday of it. */
const MONDAY_HOLIDAYS = [
  [1, 2],
  [7, 3],
  [9, 3],
  [10, 2],
] as const;

function nthMonday(year: number, month: number, nth: number): number {
  const first = getDayOfWeekIsoDateKey(formatIsoDateKey({ year, month, day: 1 }));
  return 1 + ((MONDAY - first + 7) % 7) + (nth - 1) * 7;
}

/** The usual approximation, right for 1980 to 2099. */
function equinoxDay(year: number, base: number): number {
  const years = year - 1980;
  return Math.floor(base + 0.242194 * years - Math.floor(years / 4));
}

/** Public holidays of a year under the rules in force since 2022. One-off holidays are not known. */
export function getJapaneseHolidays(year: number): Set<string> {
  const key = (month: number, day: number) => formatIsoDateKey({ year, month, day });
  const named = new Set([
    ...FIXED_HOLIDAYS.map(([month, day]) => key(month, day)),
    ...MONDAY_HOLIDAYS.map(([month, nth]) => key(month, nthMonday(year, month, nth))),
    key(3, equinoxDay(year, 20.8431)),
    key(9, equinoxDay(year, 23.2488)),
  ]);
  const holidays = new Set(named);

  for (const date of named) {
    // A holiday on a Sunday moves to the next day that is not a holiday already.
    if (getDayOfWeekIsoDateKey(date) === SUNDAY) {
      let substitute = addDaysToIsoDateKey(date, 1);
      while (named.has(substitute)) substitute = addDaysToIsoDateKey(substitute, 1);
      holidays.add(substitute);
    }
    // A single day between two holidays is one too.
    if (named.has(addDaysToIsoDateKey(date, 2))) holidays.add(addDaysToIsoDateKey(date, 1));
  }
  return holidays;
}

/** Monday to Friday, without public holidays. */
export function countWorkdays(monthKey: string): number {
  const { year, month } = parseYearMonthKey(monthKey);
  const holidays = getJapaneseHolidays(year);
  let count = 0;
  for (let day = 1; day <= getDaysInMonth(year, month); day++) {
    const date = formatIsoDateKey({ year, month, day });
    const weekday = getDayOfWeekIsoDateKey(date);
    if (weekday !== SUNDAY && weekday !== SATURDAY && !holidays.has(date)) count++;
  }
  return count;
}
