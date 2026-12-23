"use client";

import { useRouter } from "next/navigation";
import { budgetYearHref } from "../../lib/budget-year";
import { Select } from "../ui/select";

interface BudgetYearSelectorProps {
  basePath: string;
  lines: { id: string; label: string }[];
  lineId: string;
  years: string[];
  year: string;
}

export function BudgetYearSelector({
  basePath,
  lines,
  lineId,
  years,
  year,
}: BudgetYearSelectorProps) {
  const router = useRouter();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        aria-label="Select budget category"
        value={lineId}
        options={lines.map(({ id, label }) => ({ value: id, label }))}
        onChange={(id) => router.push(budgetYearHref(basePath, id, year))}
        className="w-52"
      />
      <Select
        aria-label="Select year"
        value={year}
        options={years.map((value) => ({ value, label: value }))}
        onChange={(value) => router.push(budgetYearHref(basePath, lineId, value))}
        className="w-24"
      />
    </div>
  );
}
