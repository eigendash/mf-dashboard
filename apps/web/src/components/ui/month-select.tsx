"use client";

import { shiftYearMonthKey } from "@mf-dashboard/date-utils";
import { formatMonth } from "../../lib/format";
import { Select } from "./select";

const NONE = "none";

interface MonthSelectProps {
  value?: string;
  onChange: (month: string | undefined) => void;
  /** First month on offer. */
  start: string;
  /** How many months to offer. */
  count?: number;
  /** Label for no month. Without it, a month has to be chosen. */
  emptyLabel?: string;
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
}

function MonthSelect({
  value,
  onChange,
  start,
  count = 36,
  emptyLabel,
  disabled,
  id,
  "aria-label": ariaLabel,
}: MonthSelectProps) {
  const months = Array.from({ length: count }, (_, index) => shiftYearMonthKey(start, index));
  // A month outside the range stays selectable, so opening a form never changes it.
  if (value && !months.includes(value)) months.push(value);
  months.sort();
  return (
    <Select
      id={id}
      aria-label={ariaLabel}
      disabled={disabled}
      value={value ?? NONE}
      onChange={(next) => onChange(next === NONE ? undefined : next)}
      options={[
        ...(emptyLabel ? [{ value: NONE, label: emptyLabel }] : []),
        ...months.map((month) => ({ value: month, label: formatMonth(month) })),
      ]}
    />
  );
}

export { MonthSelect };
