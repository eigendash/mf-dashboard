"use client";

import { ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatMonth } from "../../lib/format";
import { cn } from "../../lib/utils";
import { Select } from "../ui/select";

interface MonthSelectorProps {
  currentMonth: string;
  availableMonths: string[];
  basePath: string;
}

export function MonthSelectorClient({
  currentMonth,
  availableMonths,
  basePath,
}: MonthSelectorProps) {
  const router = useRouter();

  const currentIndex = availableMonths.indexOf(currentMonth);
  // availableMonths is sorted desc (newest first), so "prev" is index + 1, "next" is index - 1
  const prevMonth =
    currentIndex < availableMonths.length - 1 ? availableMonths[currentIndex + 1] : null;
  const nextMonth = currentIndex > 0 ? availableMonths[currentIndex - 1] : null;

  const options = availableMonths.map((month) => ({
    value: month,
    label: formatMonth(month),
  }));

  return (
    <div className="flex items-center gap-2">
      <MonthLink
        href={prevMonth && `${basePath}/${prevMonth}/`}
        label="Previous month"
        icon={ChevronLeft}
      />
      <Select
        value={currentMonth}
        options={options}
        onChange={(value) => {
          router.push(`${basePath}/${value}/` as Route);
        }}
        className="w-40"
        aria-label="Select month"
        textCenter
      />
      <MonthLink
        href={nextMonth && `${basePath}/${nextMonth}/`}
        label="Next month"
        icon={ChevronRight}
      />
    </div>
  );
}

function MonthLink({
  href,
  label,
  icon: Icon,
}: {
  href: string | null;
  label: string;
  icon: LucideIcon;
}) {
  const className = "flex size-9 items-center justify-center rounded-md border transition-colors";
  // Without a month to go to there is nothing to focus or click.
  if (!href) {
    return (
      <span aria-hidden="true" className={cn(className, "text-muted-foreground/40")}>
        <Icon className="size-4" />
      </span>
    );
  }
  return (
    <Link href={href as Route} aria-label={label} className={cn(className, "hover:bg-accent")}>
      <Icon className="size-4" aria-hidden="true" />
    </Link>
  );
}
