"use client";

import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { cn } from "../../lib/utils";

interface PeriodToggleOption<T extends string> {
  value: T;
  label: string;
}

interface PeriodToggleProps<T extends string> {
  options: PeriodToggleOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function PeriodToggle<T extends string>({
  options,
  value,
  onChange,
  className,
}: PeriodToggleProps<T>) {
  return (
    <ToggleGroup
      aria-label="Period"
      value={[value]}
      // One option always stays selected.
      onValueChange={(next) => next[0] && onChange(next[0] as T)}
      className={cn("inline-flex flex-wrap rounded-lg bg-muted p-1", className)}
    >
      {options.map((option) => (
        <Toggle
          key={option.value}
          value={option.value}
          className={cn(
            "h-7 cursor-pointer rounded-md px-2.5 text-xs font-medium whitespace-nowrap text-muted-foreground transition-colors",
            "hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            "data-[pressed]:bg-background data-[pressed]:text-foreground data-[pressed]:shadow-sm",
          )}
        >
          {option.label}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}
