import type { ReactNode } from "react";
import { AmountDisplay } from "../ui/amount-display";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../ui/collapsible";

interface YearSectionProps {
  year: string;
  net: number;
  defaultOpen?: boolean;
  children: ReactNode;
}

/** One year of a cash flow page. Older years start closed, with only their result showing. */
export function YearSection({ year, net, defaultOpen = false, children }: YearSectionProps) {
  return (
    <Collapsible defaultOpen={defaultOpen} className="space-y-4">
      <h2 className="border-t pt-6">
        <CollapsibleTrigger className="flex w-full items-center gap-2 text-lg font-semibold">
          {year}
          <span className="ml-auto text-sm font-normal text-muted-foreground">
            Net <AmountDisplay amount={net} type="balance" size="sm" weight="semibold" />
          </span>
        </CollapsibleTrigger>
      </h2>
      <CollapsibleContent className="space-y-4">{children}</CollapsibleContent>
    </Collapsible>
  );
}
